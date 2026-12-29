"""Turns due, approved content into published Reels, one restart-safe step at a time.

Progress is saved before each irreversible call. If the answer to the final "publish" call
is lost, we ask Meta what happened instead of trying again, so a Reel cannot go out twice."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta

from sqlalchemy import select

from . import instagram, writing
from .config import get_settings
from .content import _item, _version, require_approval
from .db import (Approval, ContentItem, Mode, PublishAttempt, Stage, Status, kv_get, lock, log_event, session,
                 utcnow)
from .errors import ApprovalRequired, Conflict, JooError
from .instagram import GraphError

log = logging.getLogger(__name__)
MAX_RETRIES = 3
DEADLINE = timedelta(hours=2)  # after the scheduled time; past this we ask you instead of posting late
MAX_POLLS = 20  # 5 one-minute polls (Meta's advice), then every 5 minutes


def tick() -> None:
    with lock("publishing") as mine:
        if not mine:
            return
        _start_due()
        with session() as s:
            ids = list(s.scalars(select(PublishAttempt.id).join(ContentItem, ContentItem.id == PublishAttempt.item_id)
                                 .where(ContentItem.status == Status.PUBLISHING,
                                        PublishAttempt.stage.not_in([Stage.PUBLISHED, Stage.FAILED]))))
        for attempt_id in ids:
            try:
                while _advance(attempt_id):
                    pass
            except Exception as e:  # keep the scheduler alive; the stage on record stays truthful
                log.exception("Publishing attempt %s crashed", attempt_id)
                _finish_failed(attempt_id, f"Unexpected error: {type(e).__name__}")


def _start_due() -> None:
    cfg = get_settings()
    now = utcnow()
    with session() as s:
        ids = list(s.scalars(select(ContentItem.id).where(ContentItem.status == Status.SCHEDULED,
                                                          ContentItem.scheduled_at <= now)))
    for item_id in ids:
        try:
            with session() as s:
                item = s.get(ContentItem, item_id)
                if item.status != Status.SCHEDULED or item.scheduled_at > now:
                    continue
                late = now - item.scheduled_at > timedelta(minutes=cfg.missed_grace_minutes)
                reason = None
                if Mode(item.mode).is_manual:
                    if not late:
                        continue  # waiting for you to post it
                    reason = "The time passed and it was not marked as posted."
                elif late:
                    reason = "The app was not running at the scheduled time. Nothing was posted."
                elif not cfg.publishing_enabled:
                    reason = "Publishing is switched off (JOO_PUBLISHING_ENABLED=false). Nothing was posted."
                if reason:
                    item.status, item.error = Status.MISSED, reason
                    log_event(s, "schedule_missed", "system", reason, item.id)
                    continue
                a = require_approval(s, item)
                account = kv_get(s, "instagram_account")
                clash = blocking_attempt(s, item.video.final_sha256, account["id"])
                if clash:
                    item.status, item.error = Status.FAILED, clash
                    log_event(s, "publish_failed", "system", clash, item.id)
                    continue
                s.add(PublishAttempt(item_id=item.id, approval_id=a.id, fingerprint=a.fingerprint,
                                     video_sha256=item.video.final_sha256, account_id=account["id"]))
                item.status, item.error = Status.PUBLISHING, None
                log_event(s, "publish_started", "system", f"@{account.get('username')}", item.id)
        except ApprovalRequired as e:
            log.warning("Item %s not published: %s", item_id, e)
            with session() as s:
                item = s.get(ContentItem, item_id)
                if item.status == Status.SCHEDULED:  # scheduled without any approval on record
                    item.status = Status.PENDING_APPROVAL
                item.error = str(e)
                log_event(s, "publish_blocked", "system", str(e), item_id)


def blocking_attempt(s, video_sha256: str, account_id: str) -> str | None:
    stages = set(s.scalars(select(PublishAttempt.stage).where(PublishAttempt.video_sha256 == video_sha256,
                                                              PublishAttempt.account_id == account_id)))
    if Stage.PUBLISHED in stages:
        return "This exact video was already published to this account."
    if Stage.PUBLISH_REQUESTED in stages:
        return "An earlier attempt may already be live on Instagram. Check the account, then confirm in the dashboard."
    return None


def _update(attempt_id: int, **values) -> None:
    with session() as s:
        a = s.get(PublishAttempt, attempt_id)
        for k, v in values.items():
            setattr(a, k, v)


def _finish_failed(attempt_id: int, message: str, status: Status = Status.FAILED) -> None:
    with session() as s:
        a = s.get(PublishAttempt, attempt_id)
        item = s.get(ContentItem, a.item_id)
        a.error = message
        if a.stage == Stage.PUBLISH_REQUESTED:  # outcome unknown: the stage stays and blocks re-posting
            message = f"It is not clear whether this was posted. Check your Instagram account, then confirm here. ({message})"
        else:
            a.stage = Stage.FAILED
        if item.status == Status.PUBLISHING:
            item.status = status
        item.error = message
        log_event(s, "publish_failed", "system", message, item.id)


def _finish_published(attempt_id: int, media_id: str | None, link: str | None) -> None:
    with session() as s:
        a = s.get(PublishAttempt, attempt_id)
        item = s.get(ContentItem, a.item_id)
        a.stage, a.media_id, a.error = Stage.PUBLISHED, media_id, None
        s.get(Approval, a.approval_id).consumed_at = utcnow()
        item.status, item.media_id, item.permalink = Status.PUBLISHED, media_id, link
        item.published_at, item.scheduled_at, item.error = utcnow(), None, None
        log_event(s, "published", "system", f"media {media_id} {link or ''}", item.id)


def _retry_or_fail(a: PublishAttempt, e: GraphError, stage: Stage) -> None:
    if e.transient and a.retries < MAX_RETRIES:
        _update(a.id, stage=stage, retries=a.retries + 1, error=str(e),
                next_step_at=utcnow() + timedelta(minutes=2 ** a.retries))
    else:
        _finish_failed(a.id, str(e))


def _advance(attempt_id: int) -> bool:
    """One step. True means the next step can run immediately."""
    cfg = get_settings()
    with session() as s:
        a = s.get(PublishAttempt, attempt_id)
        item = s.get(ContentItem, a.item_id)
        if a.stage in (Stage.PUBLISHED, Stage.FAILED) or item.status != Status.PUBLISHING:
            return False
        if a.next_step_at and a.next_step_at > utcnow():
            return False
        v = _version(s, item)
        caption, thumb = writing.final_caption(v), v.thumb_offset_ms
        path = cfg.media_dir / item.video.final_path

    if a.stage == Stage.PUBLISH_REQUESTED:
        return _reconcile(a, caption)
    if item.scheduled_at and utcnow() - item.scheduled_at > DEADLINE:
        _finish_failed(a.id, "Publishing was interrupted for too long. Nothing was posted. Pick a new time.",
                       Status.MISSED)
        return False
    if not cfg.publishing_enabled:
        _finish_failed(a.id, "Publishing was switched off before this went live. Nothing was posted.")
        return False
    try:
        if a.stage == Stage.STARTED:
            _update(a.id, container_id=instagram.create_container(caption, thumb), stage=Stage.CONTAINER_CREATED)
            return True
        if a.stage == Stage.CONTAINER_CREATED:
            instagram.upload(a.container_id, path)
            _update(a.id, stage=Stage.UPLOADED, polls=0, next_step_at=utcnow() + timedelta(seconds=60))
            return False
    except GraphError as e:
        # An unpublished container is harmless; start over with a fresh one.
        _retry_or_fail(a, e, Stage.STARTED)
        return False
    except (JooError, OSError) as e:
        _finish_failed(a.id, str(e))
        return False

    # Stage.UPLOADED: wait for Meta to finish processing, then go live.
    try:
        code, detail = instagram.container_status(a.container_id)
        if code == "IN_PROGRESS":
            if a.polls >= MAX_POLLS:
                _finish_failed(a.id, "Meta did not finish processing the video. Nothing was posted.")
            else:
                _update(a.id, polls=a.polls + 1,
                        next_step_at=utcnow() + timedelta(minutes=1 if a.polls < 5 else 5))
            return False
        if code != "FINISHED":
            _finish_failed(a.id, f"Meta could not process the video ({code} {detail}).".replace("  ", " "))
            return False
        if instagram.quota_left() <= 0:
            if a.polls >= MAX_POLLS:
                _finish_failed(a.id, "Meta's 24-hour publishing limit is reached. Reschedule for later.")
            else:
                _update(a.id, polls=a.polls + 1, next_step_at=utcnow() + timedelta(minutes=30))
            return False
    except GraphError as e:
        _retry_or_fail(a, e, Stage.UPLOADED)
        return False
    except JooError as e:
        _finish_failed(a.id, str(e))
        return False

    # Final gate: the approval must still match, byte for byte.
    try:
        with session() as s:
            item = _item(s, a.item_id)
            approval = require_approval(s, item)
            if approval.fingerprint != a.fingerprint:
                raise ApprovalRequired("The approval belongs to different content.")
            s.get(PublishAttempt, a.id).stage = Stage.PUBLISH_REQUESTED
    except ApprovalRequired as e:
        _finish_failed(a.id, str(e))
        return False
    try:
        media_id = instagram.publish(a.container_id)
    except GraphError as e:
        if e.transient:
            _update(a.id, error=str(e), polls=0, next_step_at=utcnow() + timedelta(minutes=1))
        else:  # Meta answered with a clear refusal, so nothing went live
            _update(a.id, stage=Stage.UPLOADED)
            _finish_failed(a.id, str(e))
        return False
    link = None
    try:
        link = instagram.permalink(media_id)
    except JooError:
        log.info("Published, but the link could not be fetched")
    _finish_published(a.id, media_id, link)
    return False


def _reconcile(a: PublishAttempt, caption: str) -> bool:
    """The publish call was sent but its answer never arrived. Ask, never guess."""
    try:
        code, _ = instagram.container_status(a.container_id)
        if code == "PUBLISHED":
            match = next((m for m in instagram.recent_media() if (m.get("caption") or "").strip() == caption.strip()
                          and _parse_time(m["timestamp"]) >= a.created_at - timedelta(minutes=5)), {})
            _finish_published(a.id, match.get("id"), match.get("permalink"))
            return False
        if code == "FINISHED" and a.retries < MAX_RETRIES:  # Meta confirms it is still unpublished
            _update(a.id, stage=Stage.UPLOADED, retries=a.retries + 1)
            return True
        if code in ("ERROR", "EXPIRED"):
            _update(a.id, stage=Stage.UPLOADED)
            _finish_failed(a.id, f"Meta reports {code}. Nothing was posted.")
            return False
        problem = f"Meta reports {code or 'no status'}"
    except JooError as e:
        problem = str(e)
    if a.polls >= 10:
        _finish_failed(a.id, problem)
    else:
        _update(a.id, polls=a.polls + 1, error=problem, next_step_at=utcnow() + timedelta(minutes=2))
    return False


def _parse_time(text: str) -> datetime:
    return datetime.fromisoformat(text)  # Meta sends +0000, which 3.11+ accepts


def resolve_uncertain(item_id: int, posted: bool, permalink: str | None = None) -> None:
    """You looked at Instagram and told us what happened. Dashboard only."""
    with session() as s:
        item = _item(s, item_id)
        a = s.scalars(select(PublishAttempt).where(PublishAttempt.item_id == item_id,
                                                   PublishAttempt.stage == Stage.PUBLISH_REQUESTED)).first()
        if not a or item.status == Status.PUBLISHING:
            raise Conflict("There is no unclear publishing attempt here.")
        attempt_id = a.id
        if not posted:
            a.stage = Stage.FAILED
            item.error = "You confirmed that it was not posted. You can schedule it again."
            log_event(s, "publish_resolved", "user", "not posted", item_id)
    if posted:
        _finish_published(attempt_id, None, permalink)


def is_uncertain(item_id: int) -> bool:
    with session() as s:
        item = _item(s, item_id)
        return item.status != Status.PUBLISHING and s.scalars(select(PublishAttempt.id).where(
            PublishAttempt.item_id == item_id, PublishAttempt.stage == Stage.PUBLISH_REQUESTED)).first() is not None
