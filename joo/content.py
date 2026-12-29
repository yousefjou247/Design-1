"""Content lifecycle: versions, approval, scheduling. Every rule about what may be
published is enforced here, so the dashboard and Claude cannot behave differently."""
from __future__ import annotations

import hashlib
import hmac
import json
import re
import secrets
from datetime import datetime, timedelta, timezone

from pydantic import ValidationError
from sqlalchemy import func, select

from . import writing
from .config import get_settings
from .db import (Approval, ContentItem, ContentVersion, Event, Idea, Mode, Status, Video, kv_get, log_event,
                 session, utcnow)
from .errors import ApprovalRequired, Conflict, JooError, NotFound

VERSION_FIELDS = ("hook", "alt_hook", "caption", "cta", "hashtags", "technical_terms", "cover_headline",
                  "pinned_comment", "thumb_offset_ms")
_LOCKED = {Status.PUBLISHING: "It is being published right now.", Status.PUBLISHED: "It is already published.",
           Status.NEW: "The video is still waiting to be processed.",
           Status.PROCESSING: "The video is still being processed."}


# --- helpers ---------------------------------------------------------------
def _item(s, item_id: int) -> ContentItem:
    item = s.get(ContentItem, item_id)
    if not item:
        raise NotFound(f"There is no content with ID {item_id}.")
    return item


def _editable(s, item_id: int) -> ContentItem:
    item = _item(s, item_id)
    if item.status in _LOCKED:
        raise Conflict(_LOCKED[Status(item.status)])
    return item


def _version(s, item) -> ContentVersion | None:
    return s.get(ContentVersion, item.current_version_id) if item.current_version_id else None


def file_sha256(path) -> str:
    with open(path, "rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def fingerprint(s, item) -> str | None:
    """Hash of everything that determines what appears on Instagram, and where."""
    v = _version(s, item)
    if not v or not item.video.final_sha256:
        return None
    account = "manual" if Mode(item.mode).is_manual else kv_get(s, "instagram_account", {}).get("id")
    payload = [item.id, item.video.final_sha256, writing.final_caption(v), v.thumb_offset_ms, item.mode, account]
    return hashlib.sha256(json.dumps(payload, ensure_ascii=False).encode()).hexdigest()


def _active_approval(s, item) -> Approval | None:
    return s.scalars(select(Approval).where(Approval.item_id == item.id, Approval.revoked_at.is_(None),
                                            Approval.consumed_at.is_(None)).order_by(Approval.id.desc())).first()


def _revoke(s, item, reason: str, actor: str) -> None:
    for a in s.scalars(select(Approval).where(Approval.item_id == item.id, Approval.revoked_at.is_(None),
                                              Approval.consumed_at.is_(None))):
        a.revoked_at, a.revoke_reason = utcnow(), reason
        log_event(s, "approval_revoked", actor, reason, item.id)


def _needs_review(s, item, reason: str, actor: str) -> None:
    _revoke(s, item, reason, actor)
    item.status, item.error = Status.PENDING_APPROVAL, None


def recheck_approval(s, item, actor: str = "system") -> None:
    """Drop the approval if what would be posted is no longer what was approved."""
    a = _active_approval(s, item)
    if a and a.fingerprint != fingerprint(s, item):
        _needs_review(s, item, "Content changed after approval", actor)


def require_approval(s, item, *, verify_file: bool = True) -> Approval:
    """The gate. Returns the valid approval or raises. Status alone is never trusted."""
    a = _active_approval(s, item)
    if not a:
        raise ApprovalRequired("This content is not approved. Review and approve it first.")
    problem = None
    if a.version_id != item.current_version_id and a.fingerprint != fingerprint(s, item):
        problem = "The text changed after approval."
    elif a.fingerprint != fingerprint(s, item):
        problem = "The video, account or publishing mode changed after approval."
    elif verify_file:
        path = get_settings().media_dir / item.video.final_path
        if not path.is_file():
            problem = "The approved video file is missing from this computer."
        elif file_sha256(path) != item.video.final_sha256:
            problem = "The video file on disk is not the one that was approved."
    if problem:
        _needs_review(s, item, problem, "system")
        s.commit()  # keep the revocation even though we raise
        raise ApprovalRequired(f"{problem} Approve it again.")
    return a


# --- writing ---------------------------------------------------------------
def _parse(model, data: dict):
    try:
        return model.model_validate(data)
    except ValidationError as e:
        raise JooError("; ".join(f"{'.'.join(map(str, x['loc'])) or 'input'}: {x['msg']}" for x in e.errors())) from None


def _add_version(s, item, changes: dict, actor: str) -> bool:
    old = _version(s, item)
    values = {f: getattr(old, f) for f in VERSION_FIELDS} if old else {
        f: [] if f in ("hashtags", "technical_terms") else 0 if f == "thumb_offset_ms" else "" for f in VERSION_FIELDS}
    new = {**values, **changes}
    if old and new == values:
        return False
    v = ContentVersion(item_id=item.id, number=(old.number if old else 0) + 1, author=actor, **new)
    writing.check_limits(writing.final_caption(v))
    duration = (item.video.meta or {}).get("duration")
    if duration and v.thumb_offset_ms > duration * 1000:
        raise JooError("The cover frame is after the end of the video.")
    s.add(v)
    s.flush()
    item.current_version_id = v.id
    log_event(s, "version_created", actor, f"v{v.number}: " + (", ".join(
        k.replace("_", " ") for k in changes if changes[k] != values[k]) if old else "first draft"), item.id)
    if v.caption:
        a = _active_approval(s, item)
        if not (a and a.fingerprint == fingerprint(s, item)):
            _needs_review(s, item, "Content was edited", actor)
    return True


def save_draft(item_id: int, data: dict, actor: str) -> dict:
    """Store a complete draft and send it to review."""
    d = _parse(writing.Draft, data)
    with session() as s:
        item = _editable(s, item_id)
        _add_version(s, item, d.model_dump(exclude_none=True), actor)
        if item.status in (Status.DRAFT, Status.REJECTED, Status.FAILED):
            _needs_review(s, item, "New draft", actor)
        item.generation_requested, item.generation_note = False, None
    return detail(item_id)


def edit(item_id: int, changes: dict, actor: str) -> dict:
    d = _parse(writing.DraftPatch, changes).model_dump(exclude_none=True)
    if not d:
        raise JooError("Nothing to change.")
    with session() as s:
        _add_version(s, _editable(s, item_id), d, actor)
    return detail(item_id)


def save_analysis(item_id: int, data: dict, actor: str) -> None:
    a = _parse(writing.Analysis, data)
    with session() as s:
        item = _item(s, item_id)
        if not item.video.keyframes:
            raise Conflict("The video has not been processed yet, so there is nothing to analyse.")
        item.video.analysis = a.model_dump()
        log_event(s, "analysis_saved", actor, a.main_topic, item_id)


def request_generation(item_id: int, note: str | None, actor: str) -> None:
    """Ask for a new draft. Claude Desktop picks it up; the current text stays in history."""
    with session() as s:
        item = _editable(s, item_id)
        _revoke(s, item, "A new draft was requested", actor)
        item.status, item.generation_requested = Status.DRAFT, True
        item.generation_note = (note or "").strip()[:1000] or None
        log_event(s, "generation_requested", actor, note or "", item_id)


def set_mode(item_id: int, mode: str, actor: str) -> None:
    try:
        m = Mode(mode)
    except ValueError:
        raise JooError(f"Unknown mode. Use one of: {', '.join(Mode)}.") from None
    with session() as s:
        item = _editable(s, item_id)
        if item.mode != m:
            item.mode = m
            log_event(s, "mode_changed", actor, m, item_id)
            recheck_approval(s, item, actor)


# --- approval --------------------------------------------------------------
def approve(item_id: int, via: str, expected_fingerprint: str | None = None) -> None:
    """Record approval of the exact current content. Callers must represent a human
    decision: a dashboard click, or a code that only the dashboard shows."""
    with session() as s:
        item = _editable(s, item_id)
        v = _version(s, item)
        if not v or not v.caption:
            raise Conflict("There is no caption to approve yet.")
        if item.status == Status.DRAFT:
            raise Conflict("A new draft was requested. Wait for it, or edit the text first.")
        if item.mode == Mode.REEL_API and item.video.compliance:
            raise Conflict("The video does not meet Instagram's API specs: " + "; ".join(item.video.compliance)
                           + ". Create the Instagram-ready copy first.")
        fp = fingerprint(s, item)
        if expected_fingerprint and not hmac.compare_digest(expected_fingerprint, fp):
            raise Conflict("The content changed while you were looking at it. Review the new version.")
        a = _active_approval(s, item)
        if a and a.fingerprint == fp:
            return
        _revoke(s, item, "Replaced by a newer approval", via)
        s.add(Approval(item_id=item.id, version_id=v.id, fingerprint=fp, via=via))
        item.status, item.error = Status.APPROVED, None
        log_event(s, "approved", via, f"v{v.number} {fp[:12]}", item.id)


def _approval_key() -> bytes:
    path = get_settings().secrets_dir / "approval.key"
    try:
        with open(path, "xb") as f:
            f.write(secrets.token_bytes(32))
        path.chmod(0o600)
    except FileExistsError:
        pass
    return path.read_bytes()


def approval_code(item_id: int) -> str | None:
    """Six digits tied to the exact content. Shown in the dashboard only, never by an MCP tool."""
    with session() as s:
        fp = fingerprint(s, _item(s, item_id))
    if not fp:
        return None
    digest = hmac.new(_approval_key(), fp.encode(), hashlib.sha256).digest()
    return f"{int.from_bytes(digest[:8], 'big') % 1_000_000:06d}"


def approve_with_code(item_id: int, code: str) -> None:
    with session() as s:
        _item(s, item_id)
        bad = s.scalar(select(func.count(Event.id)).where(
            Event.item_id == item_id, Event.kind == "approval_code_rejected", Event.at > utcnow() - timedelta(hours=1)))
    if bad >= 5:
        raise ApprovalRequired("Too many wrong codes. Approve this one with the button in the dashboard.")
    right = approval_code(item_id)
    if not right or not hmac.compare_digest(right.encode(), str(code).strip().encode()):
        with session() as s:
            log_event(s, "approval_code_rejected", "claude", "", item_id)
        raise ApprovalRequired("Wrong or outdated approval code. The user must open the dashboard, review the "
                               "content and read out the code shown there. The code changes with the content.")
    with session() as s:
        fp = fingerprint(s, _item(s, item_id))
    approve(item_id, via="claude+code", expected_fingerprint=fp)


def reject(item_id: int, reason: str, actor: str) -> None:
    with session() as s:
        item = _editable(s, item_id)
        _revoke(s, item, "Rejected", actor)
        item.status, item.scheduled_at, item.generation_requested = Status.REJECTED, None, False
        log_event(s, "rejected", actor, reason, item_id)


# --- scheduling ------------------------------------------------------------
def parse_when(text: str) -> datetime:
    """ISO date-time. Without an offset it means your configured time zone."""
    try:
        dt = datetime.fromisoformat(text.strip())
    except ValueError:
        raise JooError("Use a date and time like 2026-05-22T18:00.") from None
    if len(text.strip()) <= 10:
        raise JooError("Include a time as well, like 2026-05-22T18:00.")
    return (dt if dt.tzinfo else dt.replace(tzinfo=get_settings().tz)).astimezone(timezone.utc)


def _future(when: datetime) -> None:
    if when <= utcnow():
        raise JooError("That time has already passed.")
    if when > utcnow() + timedelta(days=365):
        raise JooError("That is more than a year away.")


def schedule(item_id: int, when: datetime, actor: str) -> dict:
    _future(when)
    with session() as s:
        item = _editable(s, item_id)
        if item.mode == Mode.REEL_API and not kv_get(s, "instagram_account"):
            raise Conflict("Instagram is not connected. Connect it in Settings, or switch to manual posting.")
        require_approval(s, item)
        if item.mode == Mode.REEL_API:
            from .publisher import blocking_attempt

            clash = blocking_attempt(s, item.video.final_sha256, kv_get(s, "instagram_account")["id"])
            if clash:
                raise Conflict(clash)
        item.scheduled_at, item.status, item.error = when, Status.SCHEDULED, None
        log_event(s, "scheduled", actor, when.isoformat(), item_id)
    return detail(item_id)


def plan_date(item_id: int, when: datetime | None, actor: str) -> None:
    """Pencil in a date before approval. Nothing is published from this alone."""
    if when:
        _future(when)
    with session() as s:
        item = _editable(s, item_id)
        if item.status == Status.SCHEDULED:
            raise Conflict("Already scheduled. Reschedule or cancel it instead.")
        item.scheduled_at = when
        log_event(s, "date_planned", actor, when.isoformat() if when else "cleared", item_id)


def cancel_schedule(item_id: int, actor: str) -> None:
    with session() as s:
        item = _editable(s, item_id)
        if item.status not in (Status.SCHEDULED, Status.MISSED):
            raise Conflict("This content is not scheduled.")
        item.scheduled_at, item.error = None, None
        item.status = Status.APPROVED if _active_approval(s, item) else Status.PENDING_APPROVAL
        log_event(s, "schedule_cancelled", actor, "", item_id)


def mark_posted_manually(item_id: int, permalink: str) -> None:
    """Record a post you made by hand. Dashboard only."""
    if not re.fullmatch(r"https://(www\.)?instagram\.com/[\w\-./]+(\?[\w=&%\-.]*)?", permalink.strip()):
        raise JooError("Paste the instagram.com link of the post.")
    with session() as s:
        item = _editable(s, item_id)
        if not Mode(item.mode).is_manual:
            raise Conflict("Switch this content to a manual mode first.")
        a = require_approval(s, item)
        a.consumed_at = item.published_at = utcnow()
        item.status, item.permalink, item.scheduled_at, item.error = Status.PUBLISHED, permalink.strip(), None, None
        log_event(s, "published", "user", f"manual {permalink}", item_id)


# --- reading ---------------------------------------------------------------
def _local(dt: datetime | None) -> str | None:
    return dt.astimezone(get_settings().tz).isoformat(timespec="minutes") if dt else None


def summary(s, item) -> dict:
    v = _version(s, item)
    return {
        "id": item.id, "status": item.status, "mode": item.mode, "name": item.video.original_name,
        "caption": v.caption if v else "", "hook": v.hook if v else "",
        "cover_headline": v.cover_headline if v else "",
        "duration": (item.video.meta or {}).get("duration"),
        "created_at": _local(item.created_at), "scheduled_at": _local(item.scheduled_at),
        "published_at": _local(item.published_at), "permalink": item.permalink, "error": item.error,
        "generation_requested": item.generation_requested, "generation_note": item.generation_note,
    }


def detail(item_id: int) -> dict:
    with session() as s:
        item = _item(s, item_id)
        v = _version(s, item)
        a = _active_approval(s, item)
        fp = fingerprint(s, item)
        version = {f: getattr(v, f) for f in VERSION_FIELDS} | {"number": v.number, "author": v.author} if v else None
        return summary(s, item) | {
            "version": version, "final_caption": writing.final_caption(v) if v else "",
            "warnings": writing.lint(version) if version else [],
            "approved": bool(a and a.fingerprint == fp), "fingerprint": fp,
            "video": {"source": item.video.source, "size": item.video.size, "meta": item.video.meta,
                      "analysis": item.video.analysis, "compliance": item.video.compliance or [],
                      "keyframes": item.video.keyframes or [], "converted": bool(item.video.publish_path)},
            "versions": [{"number": x.number, "author": x.author, "created_at": _local(x.created_at),
                          "caption": x.caption} for x in s.scalars(select(ContentVersion).where(
                              ContentVersion.item_id == item.id).order_by(ContentVersion.number.desc()))],
            "events": events(s, item_id=item.id),
        }


def list_items(statuses: list[str] | None = None, limit: int = 100, month: str | None = None,
               generation_requested: bool | None = None) -> list[dict]:
    q = select(ContentItem).order_by(ContentItem.created_at.desc(), ContentItem.id.desc())
    if statuses:
        try:
            q = q.where(ContentItem.status.in_([Status(x.upper()) for x in statuses]))
        except ValueError:
            raise JooError(f"Unknown status. Use: {', '.join(Status)}.") from None
    if generation_requested is not None:
        q = q.where(ContentItem.generation_requested == generation_requested)
    if month:
        m = re.fullmatch(r"(\d{4})-(\d{2})", month)
        if not m or not 1 <= int(m[2]) <= 12:
            raise JooError("Use a month like 2026-05.")
        y, mo = int(m[1]), int(m[2])
        tz = get_settings().tz
        q = q.where(ContentItem.published_at >= datetime(y, mo, 1, tzinfo=tz),
                    ContentItem.published_at < datetime(y + mo // 12, mo % 12 + 1, 1, tzinfo=tz))
    with session() as s:
        return [summary(s, i) for i in s.scalars(q.limit(max(1, min(limit, 500))))]


def events(s, item_id: int | None = None, limit: int = 100) -> list[dict]:
    q = select(Event).order_by(Event.id.desc()).limit(limit)
    if item_id:
        q = q.where(Event.item_id == item_id)
    return [{"at": _local(e.at), "item_id": e.item_id, "kind": e.kind, "actor": e.actor, "detail": e.detail}
            for e in s.scalars(q)]


def counts() -> dict:
    with session() as s:
        rows = dict(s.execute(select(ContentItem.status, func.count()).group_by(ContentItem.status)).all())
        dup = s.scalar(select(func.count(Video.id)).where(Video.duplicate_of_id.is_not(None)))
    return {"total": sum(rows.values()), "duplicates": dup} | {x.value: rows.get(x.value, 0) for x in Status}


# --- ideas -----------------------------------------------------------------
def save_ideas(ideas: list[dict]) -> int:
    if not 1 <= len(ideas) <= 30:
        raise JooError("Send between 1 and 30 ideas.")
    with session() as s:
        for i in ideas:
            if not str(i.get("title", "")).strip():
                raise JooError("Every idea needs a title.")
            s.add(Idea(topic=str(i.get("topic", ""))[:100], title=str(i["title"])[:500],
                       hook=str(i.get("hook", ""))[:500], notes=str(i.get("notes", ""))[:2000]))
    return len(ideas)


def list_ideas(limit: int = 100) -> list[dict]:
    with session() as s:
        return [{"id": i.id, "topic": i.topic, "title": i.title, "hook": i.hook, "notes": i.notes,
                 "created_at": _local(i.created_at)}
                for i in s.scalars(select(Idea).order_by(Idea.id.desc()).limit(limit))]


def delete_idea(idea_id: int) -> None:
    with session() as s:
        i = s.get(Idea, idea_id)
        if not i:
            raise NotFound("That idea no longer exists.")
        s.delete(i)
