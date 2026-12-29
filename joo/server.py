"""Local web server: dashboard + JSON API. Binds to 127.0.0.1 only."""
from __future__ import annotations

import html
import logging
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware

from . import backup, content, drive, health, instagram, library, publisher
from .config import get_settings
from .db import ContentItem, Video, init_db, lock, log_event, session
from .errors import JooError, NotFound

log = logging.getLogger(__name__)
STATIC = Path(__file__).parent / "static"


class Text(BaseModel):
    text: str = Field("", max_length=1000)


class ApproveIn(BaseModel):
    fingerprint: str = Field(min_length=1)


class WhenIn(BaseModel):
    when: str | None = None


class ModeIn(BaseModel):
    mode: str


class LinkIn(BaseModel):
    permalink: str = Field(max_length=500)


class ResolveIn(BaseModel):
    posted: bool


class TokenIn(BaseModel):
    token: str = Field(min_length=10, max_length=2000)


class AccountIn(BaseModel):
    account_id: str


def create_app(jobs: bool = True) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app):
        init_db()
        if not jobs:
            yield
            return
        from . import jobs as j

        with lock("backend") as mine:
            if not mine:
                raise RuntimeError("JOO Social AI is already running.")
            j.beat()
            sch = j.start()
            yield
            sch.shutdown(wait=False)

    app = FastAPI(title="JOO Social AI", lifespan=lifespan, docs_url=None, redoc_url=None)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])

    @app.middleware("http")
    async def guard(request: Request, call_next):
        # Other websites open in your browser must not be able to press buttons here.
        if request.method not in ("GET", "HEAD"):
            origin = request.headers.get("origin")
            port = get_settings().port
            if request.headers.get("x-joo") != "1" or (
                    origin and origin not in (f"http://127.0.0.1:{port}", f"http://localhost:{port}")):
                return JSONResponse({"error": "Blocked: this request did not come from the dashboard."}, 403)
        r = await call_next(request)
        r.headers["Content-Security-Policy"] = "default-src 'self'; frame-ancestors 'none'; base-uri 'none'"
        r.headers["X-Content-Type-Options"] = "nosniff"
        r.headers["Referrer-Policy"] = "no-referrer"
        if not request.url.path.startswith("/media"):
            r.headers["Cache-Control"] = "no-store"
        return r

    @app.exception_handler(JooError)
    async def joo_error(_, e: JooError):
        return JSONResponse({"error": str(e)}, e.status_code)

    @app.exception_handler(RequestValidationError)
    async def bad_input(_, e):
        return JSONResponse({"error": "; ".join(f"{x['loc'][-1]}: {x['msg']}" for x in e.errors())}, 422)

    @app.exception_handler(Exception)
    async def crash(_, e):
        log.error("Unhandled error", exc_info=e)
        return JSONResponse({"error": "Something went wrong. Details are in data/logs/app.log."}, 500)

    app.mount("/static", StaticFiles(directory=STATIC), name="static")

    @app.get("/", include_in_schema=False)
    def index():
        return FileResponse(STATIC / "index.html")

    # --- reading -----------------------------------------------------------
    @app.get("/api/overview")
    def overview():
        return {"counts": content.counts(), "health": health.report()}

    @app.get("/api/settings")
    def settings():
        return health.report()

    @app.get("/api/items")
    def items(status: str | None = None, month: str | None = None):
        return content.list_items(status.split(",") if status else None, limit=500, month=month)

    def full(item_id: int) -> dict:
        return content.detail(item_id) | {"approval_code": content.approval_code(item_id),
                                          "uncertain": publisher.is_uncertain(item_id)}

    @app.get("/api/items/{item_id}")
    def item(item_id: int):
        return full(item_id)

    @app.get("/api/events")
    def events(limit: int = Query(200, ge=1, le=1000)):
        with session() as s:
            return content.events(s, limit=limit)

    @app.get("/api/ideas")
    def ideas():
        return content.list_ideas()

    @app.delete("/api/ideas/{idea_id}")
    def delete_idea(idea_id: int):
        content.delete_idea(idea_id)
        return {"ok": True}

    def media_file(item_id: int, frame: int | None) -> Path:
        with session() as s:
            i = s.get(ContentItem, item_id)
            if not i:
                raise NotFound("No such content.")
            if frame is None:
                path = get_settings().media_dir / i.video.final_path
            else:
                frames = i.video.keyframes or []
                if not 0 <= frame < len(frames):
                    raise NotFound("No such frame.")
                path = get_settings().media_dir / str(i.video_id) / "frames" / frames[frame]["file"]
        if not path.is_file():
            raise NotFound("The file is missing from this computer.")
        return path

    @app.get("/media/{item_id}/video")
    def video(item_id: int):
        path = media_file(item_id, None)
        # .mov served as mp4 so Chrome will try to play it
        kind = "video/webm" if path.suffix == ".webm" else "video/mp4"
        return FileResponse(path, media_type=kind, headers={"Cache-Control": "no-cache"})

    @app.get("/media/{item_id}/frame/{n}")
    def frame(item_id: int, n: int):
        return FileResponse(media_file(item_id, n), media_type="image/jpeg")

    # --- library -----------------------------------------------------------
    @app.put("/api/videos")
    async def upload(request: Request, name: str = Query(max_length=300)):
        library.check_type(name)
        limit = get_settings().max_video_mb * 1_000_000
        library.check_size(int(request.headers.get("content-length") or 0))
        tmp = get_settings().media_dir / f"upload-{uuid.uuid4().hex}.part"
        try:
            size = 0
            with open(tmp, "wb") as f:
                async for chunk in request.stream():
                    size += len(chunk)
                    if size > limit:
                        library.check_size(size)
                    await run_in_threadpool(f.write, chunk)
            if not size:
                raise JooError("The file is empty.")
            vid = await run_in_threadpool(library.register, tmp, name, source="local")
        finally:
            tmp.unlink(missing_ok=True)

        def result():
            with session() as s:
                v = s.get(Video, vid)
                dup = v.duplicate_of_id is not None
                original = s.get(Video, v.duplicate_of_id) if dup else v
                return {"item_id": original.item.id, "duplicate": dup}

        return await run_in_threadpool(result)

    @app.post("/api/items/{item_id}/retry")
    def retry(item_id: int):
        library.retry_processing(item_id)
        return full(item_id)

    @app.post("/api/items/{item_id}/convert")
    def convert(item_id: int):
        library.make_instagram_copy(item_id)
        return full(item_id)

    # --- review ------------------------------------------------------------
    @app.patch("/api/items/{item_id}")
    def edit(item_id: int, changes: dict):
        content.edit(item_id, changes, actor="user")
        return full(item_id)

    @app.post("/api/items/{item_id}/approve")
    def approve(item_id: int, body: ApproveIn):
        content.approve(item_id, via="dashboard", expected_fingerprint=body.fingerprint)
        return full(item_id)

    @app.post("/api/items/{item_id}/reject")
    def reject(item_id: int, body: Text):
        content.reject(item_id, body.text, actor="user")
        return full(item_id)

    @app.post("/api/items/{item_id}/regenerate")
    def regenerate(item_id: int, body: Text):
        content.request_generation(item_id, body.text, actor="user")
        return full(item_id)

    @app.post("/api/items/{item_id}/mode")
    def mode(item_id: int, body: ModeIn):
        content.set_mode(item_id, body.mode, actor="user")
        return full(item_id)

    @app.post("/api/items/{item_id}/schedule")
    def schedule(item_id: int, body: WhenIn):
        content.schedule(item_id, content.parse_when(body.when or ""), actor="user")
        return full(item_id)

    @app.post("/api/items/{item_id}/plan")
    def plan(item_id: int, body: WhenIn):
        content.plan_date(item_id, content.parse_when(body.when) if body.when else None, actor="user")
        return full(item_id)

    @app.post("/api/items/{item_id}/cancel")
    def cancel(item_id: int):
        content.cancel_schedule(item_id, actor="user")
        return full(item_id)

    @app.post("/api/items/{item_id}/posted")
    def posted(item_id: int, body: LinkIn):
        content.mark_posted_manually(item_id, body.permalink)
        return full(item_id)

    @app.post("/api/items/{item_id}/resolve")
    def resolve(item_id: int, body: ResolveIn):
        publisher.resolve_uncertain(item_id, posted=body.posted)
        return full(item_id)

    # --- connections -------------------------------------------------------
    @app.post("/api/drive/connect")
    def drive_connect():
        drive.connect_in_background()
        return {"ok": True}

    @app.post("/api/drive/disconnect")
    def drive_disconnect():
        drive.disconnect()
        return {"ok": True}

    @app.post("/api/drive/sync")
    def drive_sync():
        return drive.sync()

    @app.post("/api/instagram/connect")
    def ig_connect():
        return {"url": instagram.login_url()}

    @app.get("/api/instagram/callback", response_class=HTMLResponse)
    def ig_callback(code: str = "", state: str = "", error_description: str = ""):
        try:
            if not code:
                raise JooError(error_description or "Meta did not return a login code.")
            r = instagram.finish_login(code, state)
            msg = f"Connected @{r['connected']['username']}." if r["connected"] else "Choose an account in Settings."
        except JooError as e:
            msg = str(e)
        return HTMLResponse(f'<!doctype html><meta charset="utf-8"><title>JOO Social AI</title>'
                            f'<link rel="stylesheet" href="/static/app.css"><main class="callback"><h1>Instagram</h1>'
                            f'<p>{html.escape(msg)}</p><a class="btn primary" href="{get_settings().base_url}/#settings">'
                            f'Back to Settings</a></main>')

    @app.post("/api/instagram/token")
    def ig_token(body: TokenIn):
        return instagram.connect_with_user_token(body.token)

    @app.post("/api/instagram/choose")
    def ig_choose(body: AccountIn):
        return instagram.choose_account(body.account_id)

    @app.post("/api/instagram/check")
    def ig_check():
        return instagram.check_token()

    @app.post("/api/instagram/disconnect")
    def ig_disconnect():
        instagram.disconnect()
        return {"ok": True}

    @app.post("/api/backup")
    def make_backup():
        return {"file": str(backup.create())}

    return app
