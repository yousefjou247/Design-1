"""Official Meta Instagram Graph API client.

Uses Facebook Login for Business plus RESUMABLE UPLOAD, the documented way to send a file
straight from this computer. No public video URL or hosting is involved:
https://developers.facebook.com/docs/instagram-platform/content-publishing/resumable-uploads

Not available on this route (Meta needs a public URL for them): custom cover images and
Trial Reels. The cover is a frame of the video (thumb_offset)."""
from __future__ import annotations

import hashlib
import hmac
import secrets
from pathlib import Path
from urllib.parse import urlencode

import httpx

from . import secrets_store
from .config import get_settings
from .db import kv_get, kv_set, log_event, session, utcnow
from .errors import JooError, NotConnected

TOKEN_KEY, USER_TOKEN_KEY = "instagram_page_token", "instagram_user_token"
SCOPES = ["instagram_basic", "instagram_content_publish", "pages_show_list", "pages_read_engagement"]
TRANSIENT_CODES = {1, 2, 4, 17, 32, 341, 613}
_transport = None  # tests replace this


class GraphError(JooError):
    status_code = 502

    def __init__(self, message: str, *, transient: bool, code: int | None = None):
        if code == 190:
            message = f"Instagram access was refused. Reconnect Instagram in Settings. ({message})"
        super().__init__(message)
        self.transient, self.code = transient, code


def _request(method: str, url: str, timeout: float = 60, **kw) -> dict:
    try:
        with httpx.Client(transport=_transport, timeout=timeout) as c:
            r = c.request(method, url, **kw)
    except httpx.TransportError as e:
        raise GraphError(f"Could not reach Meta ({type(e).__name__}).", transient=True) from None
    try:
        body = r.json()
    except ValueError:
        body = {}
    if not isinstance(body, dict):
        body = {}
    if r.is_success and "error" not in body:
        return body
    err = body.get("error")
    if not isinstance(err, dict):
        err = {"message": str(body.get("debug_info", {}).get("message") or f"HTTP {r.status_code}")}
    code = err.get("code")
    raise GraphError(f"Meta: {err.get('error_user_msg') or err.get('message')}", code=code,
                     transient=bool(err.get("is_transient")) or r.status_code >= 500 or code in TRANSIENT_CODES)


def _graph(method: str, path: str, params: dict, token: str | None = None) -> dict:
    s = get_settings()
    if token:
        params = params | {"access_token": token}
        if s.meta_app_secret:
            params["appsecret_proof"] = hmac.new(s.meta_app_secret.encode(), token.encode(), hashlib.sha256).hexdigest()
    url = f"https://graph.facebook.com/{s.graph_version}/{path}"
    return _request(method, url, **({"params": params} if method == "GET" else {"data": params}))


# --- connection --------------------------------------------------------------
def redirect_uri() -> str:
    return f"http://localhost:{get_settings().port}/api/instagram/callback"


def _need_app() -> None:
    s = get_settings()
    if not (s.meta_app_id and s.meta_app_secret):
        raise NotConnected("Add JOO_META_APP_ID and JOO_META_APP_SECRET to .env first. See INSTAGRAM_SETUP.md.")


def login_url() -> str:
    _need_app()
    s = get_settings()
    state = secrets.token_urlsafe(32)
    with session() as db:
        kv_set(db, "instagram_oauth", {"state": state, "at": utcnow().timestamp()})
    q = {"client_id": s.meta_app_id, "redirect_uri": redirect_uri(), "state": state, "response_type": "code"}
    q |= {"config_id": s.meta_config_id} if s.meta_config_id else {"scope": ",".join(SCOPES)}
    return f"https://www.facebook.com/{s.graph_version}/dialog/oauth?{urlencode(q)}"


def finish_login(code: str, state: str) -> dict:
    _need_app()
    with session() as db:
        saved = kv_get(db, "instagram_oauth", {})
        kv_set(db, "instagram_oauth", None)
    if not saved or not hmac.compare_digest(saved["state"].encode(), state.encode()) or \
            utcnow().timestamp() - saved["at"] > 900:
        raise JooError("This login link expired or did not start here. Click Connect again.")
    s = get_settings()
    r = _graph("GET", "oauth/access_token", {"client_id": s.meta_app_id, "client_secret": s.meta_app_secret,
                                             "redirect_uri": redirect_uri(), "code": code})
    return connect_with_user_token(r["access_token"])


def connect_with_user_token(token: str, account_id: str | None = None) -> dict:
    """Swap a user token for a long-lived one, then keep the Page token, which Meta
    documents as having no expiry date."""
    _need_app()
    s = get_settings()
    long = _graph("GET", "oauth/access_token", {"grant_type": "fb_exchange_token", "client_id": s.meta_app_id,
                  "client_secret": s.meta_app_secret, "fb_exchange_token": token.strip()})["access_token"]
    pages = _graph("GET", "me/accounts", {"limit": 100,
                   "fields": "id,name,access_token,instagram_business_account{id,username}"}, long).get("data", [])
    found = [p for p in pages if p.get("instagram_business_account") and p.get("access_token")]
    if not found:
        raise JooError("No Facebook Page with a linked Instagram Professional account was found. See INSTAGRAM_SETUP.md.")
    chosen = found[0] if len(found) == 1 else next(
        (p for p in found if p["instagram_business_account"]["id"] == account_id), None)
    if not chosen:
        secrets_store.put(USER_TOKEN_KEY, long)
        choices = [{"id": p["instagram_business_account"]["id"], "page_name": p["name"],
                    "username": p["instagram_business_account"].get("username")} for p in found]
        with session() as db:
            kv_set(db, "instagram_choices", choices)
        return {"connected": None, "choices": choices}
    ig = chosen["instagram_business_account"]
    account = {"id": ig["id"], "username": ig.get("username"), "page_name": chosen["name"]}
    secrets_store.put(TOKEN_KEY, chosen["access_token"])
    secrets_store.delete(USER_TOKEN_KEY)
    with session() as db:
        kv_set(db, "instagram_account", account)
        kv_set(db, "instagram_choices", None)
        log_event(db, "instagram_connected", "user", f"@{account['username']}")
    return {"connected": account, "choices": []}


def choose_account(account_id: str) -> dict:
    token = secrets_store.get(USER_TOKEN_KEY)
    if not token:
        raise NotConnected("Connect Instagram again, then choose the account.")
    r = connect_with_user_token(token, account_id)
    if not r["connected"]:
        raise JooError("That account is not in the list.")
    return r


def disconnect() -> None:
    secrets_store.delete(TOKEN_KEY)
    secrets_store.delete(USER_TOKEN_KEY)
    with session() as db:
        kv_set(db, "instagram_account", None)
        kv_set(db, "instagram_choices", None)
        log_event(db, "instagram_disconnected", "user")


def _auth() -> tuple[str, str]:
    with session() as db:
        account = kv_get(db, "instagram_account")
    token = secrets_store.get(TOKEN_KEY)
    if not account or not token:
        raise NotConnected("Instagram is not connected.")
    return account["id"], token


def check_token() -> dict:
    ig, token = _auth()
    return _graph("GET", ig, {"fields": "id,username"}, token)


# --- publishing steps (called only by publisher.py, after the approval gate) ---
def create_container(caption: str, thumb_offset_ms: int) -> str:
    ig, token = _auth()
    return _graph("POST", f"{ig}/media", {"media_type": "REELS", "upload_type": "resumable", "caption": caption,
                                          "thumb_offset": thumb_offset_ms}, token)["id"]


def upload(container_id: str, path: Path) -> None:
    _, token = _auth()
    size = path.stat().st_size
    with open(path, "rb") as f:
        _request("POST", f"https://rupload.facebook.com/ig-api-upload/{get_settings().graph_version}/{container_id}",
                 timeout=600, content=f,
                 headers={"Authorization": f"OAuth {token}", "offset": "0", "file_size": str(size),
                          "Content-Length": str(size)})


def container_status(container_id: str) -> tuple[str, str]:
    _, token = _auth()
    r = _graph("GET", container_id, {"fields": "id,status,status_code"}, token)
    return r.get("status_code", ""), r.get("status", "")


def quota_left() -> int:
    ig, token = _auth()
    data = _graph("GET", f"{ig}/content_publishing_limit", {"fields": "config,quota_usage"}, token).get("data") or [{}]
    return data[0].get("config", {}).get("quota_total", 50) - data[0].get("quota_usage", 0)


def publish(container_id: str) -> str:
    ig, token = _auth()
    return _graph("POST", f"{ig}/media_publish", {"creation_id": container_id}, token)["id"]


def permalink(media_id: str) -> str | None:
    _, token = _auth()
    return _graph("GET", media_id, {"fields": "permalink"}, token).get("permalink")


def recent_media() -> list[dict]:
    ig, token = _auth()
    return _graph("GET", f"{ig}/media", {"fields": "id,caption,permalink,timestamp", "limit": 25}, token).get("data", [])
