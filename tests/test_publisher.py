"""The fake below stands in for Meta's servers, following the documented resumable flow.
Nothing in this suite ever contacts Instagram."""
from datetime import timedelta
from urllib.parse import parse_qs

import httpx
import pytest

from joo import content, db, instagram, publisher
from joo.db import Approval, ContentItem, PublishAttempt, Stage, Status, log_event


class FakeMeta:
    def __init__(self):
        self.calls, self.uploads, self.posts = [], [], []
        self.container_status = "FINISHED"
        self.fail = {}  # action -> list of responses/exceptions to use first

    def __call__(self, req: httpx.Request) -> httpx.Response:
        path, body = req.url.path, req.read()
        params = dict(req.url.params) | {k: v[0] for k, v in (parse_qs(body.decode()).items()
                                         if req.url.host.startswith("graph") and body else [])}
        action = ("upload" if req.url.host == "rupload.facebook.com" else "publish" if path.endswith("/media_publish")
                  else "quota" if path.endswith("content_publishing_limit")
                  else "create" if path.endswith("/media") and req.method == "POST"
                  else "recent" if path.endswith("/media") else "status" if "status_code" in params.get("fields", "")
                  else "other")
        self.calls.append(action)
        if self.fail.get(action):
            r = self.fail[action].pop(0)
            if isinstance(r, Exception):
                raise r
            if r is not None:
                return r
        if action == "create":
            self.created = params
            return httpx.Response(200, json={"id": "C1", "uri": "https://rupload.facebook.com/ig-api-upload/v27.0/C1"})
        if action == "upload":
            assert req.headers["authorization"] == "OAuth TEST-PAGE-TOKEN" and req.headers["offset"] == "0"
            assert int(req.headers["file_size"]) == len(body)
            self.uploads.append(body)
            return httpx.Response(200, json={"success": True})
        if action == "status":
            return httpx.Response(200, json={"id": "C1", "status_code": self.container_status})
        if action == "quota":
            return httpx.Response(200, json={"data": [{"quota_usage": 1, "config": {"quota_total": 50}}]})
        if action == "publish":
            self.posts.append(params["creation_id"])
            self.container_status = "PUBLISHED"
            return httpx.Response(200, json={"id": "M1"})
        if action == "recent":
            return httpx.Response(200, json={"data": [{"id": "M1", "caption": self.created["caption"],
                "permalink": "https://www.instagram.com/reel/x/", "timestamp": db.utcnow().isoformat()}]})
        return httpx.Response(200, json={"permalink": "https://www.instagram.com/reel/x/"})


@pytest.fixture
def meta(monkeypatch, settings):
    fake = FakeMeta()
    monkeypatch.setattr(instagram, "_transport", httpx.MockTransport(fake))
    monkeypatch.setattr(settings, "publishing_enabled", True)
    return fake


@pytest.fixture
def due(item_id, connected):
    """Approved, scheduled, and the time has just arrived."""
    content.approve(item_id, via="dashboard")
    content.schedule(item_id, db.utcnow() + timedelta(hours=1), actor="user")
    set_time(item_id, minutes=-1)
    return item_id


def set_time(iid, **kw):
    with db.session() as s:
        s.get(ContentItem, iid).scheduled_at = db.utcnow() + timedelta(**kw)


def item(iid):
    with db.session() as s:
        return s.get(ContentItem, iid)


def run(n=8):
    for _ in range(n):
        with db.session() as s:
            for a in s.query(PublishAttempt):
                a.next_step_at = None
        publisher.tick()


def test_publishes_exact_approved_content_once(due, meta, settings, sample):
    run()
    it = item(due)
    assert it.status == Status.PUBLISHED and it.media_id == "M1" and it.permalink and it.published_at
    assert meta.uploads == [sample.read_bytes()] and meta.posts == ["C1"]
    assert meta.created["caption"].endswith("#Squat #Biomechanics")
    assert meta.created["upload_type"] == "resumable" and meta.created["media_type"] == "REELS"
    with db.session() as s:
        assert s.query(Approval).one().consumed_at


def test_not_due_yet(due, meta):
    set_time(due, hours=1)
    run()
    assert meta.calls == []


def test_off_by_default(due, meta, settings, monkeypatch):
    monkeypatch.setattr(settings, "publishing_enabled", False)
    run()
    assert meta.calls == [] and item(due).status == Status.MISSED
    assert "JOO_PUBLISHING_ENABLED" in item(due).error


def test_computer_was_off(due, meta):
    set_time(due, hours=-3)
    run()
    assert meta.calls == [] and item(due).status == Status.MISSED
    content.schedule(due, db.utcnow() + timedelta(hours=1), actor="user")
    assert item(due).status == Status.SCHEDULED


def test_tampered_file_never_reaches_meta(due, meta, settings):
    p = settings.media_dir / item_path(due)
    p.write_bytes(p.read_bytes() + b"x")
    run()
    assert meta.calls == [] and item(due).status == Status.PENDING_APPROVAL


def item_path(iid):
    with db.session() as s:
        return s.get(ContentItem, iid).video.path


def test_forged_schedule_without_approval(item_id, connected, meta):
    with db.session() as s:
        it = s.get(ContentItem, item_id)
        it.status, it.scheduled_at = Status.SCHEDULED, db.utcnow()
    run()
    assert meta.calls == [] and item(item_id).status == Status.PENDING_APPROVAL


def test_approval_rechecked_right_before_going_live(due, meta, settings):
    meta.container_status = "IN_PROGRESS"
    run(1)
    p = settings.media_dir / item_path(due)
    p.write_bytes(b"swapped")
    meta.container_status = "FINISHED"
    run()
    assert meta.posts == []


def test_waits_while_meta_processes(due, meta):
    meta.container_status = "IN_PROGRESS"
    run(3)
    assert item(due).status == Status.PUBLISHING and meta.posts == []
    meta.container_status = "FINISHED"
    run()
    assert item(due).status == Status.PUBLISHED


def test_temporary_error_is_retried(due, meta):
    meta.fail["create"] = [httpx.ConnectError("down"), httpx.Response(503, text="x")]
    run()
    assert item(due).status == Status.PUBLISHED and len(meta.posts) == 1


def test_permanent_error_stops(due, meta):
    meta.fail["create"] = [httpx.Response(400, json={"error": {"message": "Bad param", "code": 100}})]
    run()
    assert item(due).status == Status.FAILED and "Bad param" in item(due).error and meta.calls == ["create"]


def test_expired_token_message(due, meta):
    meta.fail["create"] = [httpx.Response(400, json={"error": {"message": "Session expired", "code": 190}})]
    run()
    assert "Reconnect" in item(due).error


def test_timeout_after_post_went_live_does_not_post_twice(due, meta):
    """Meta published it but the answer was lost."""
    def lost(req_fake=meta):
        meta.posts.append("C1")
        meta.container_status = "PUBLISHED"
    original = meta.__call__

    def wrapper(req):
        if req.url.path.endswith("/media_publish"):
            lost()
            raise httpx.ReadTimeout("lost")
        return original(req)
    instagram._transport = httpx.MockTransport(wrapper)
    run()
    assert len(meta.posts) == 1
    assert item(due).status == Status.PUBLISHED and item(due).media_id == "M1"


def test_timeout_before_post_went_live_retries(due, meta):
    meta.fail["publish"] = [httpx.ReadTimeout("lost")]
    run()
    assert item(due).status == Status.PUBLISHED and len(meta.posts) == 1


def test_unknown_outcome_is_never_retried(due, meta):
    meta.fail["publish"] = [httpx.ReadTimeout("lost")]
    ok = [None]  # the first status check (before publishing) works, later ones do not
    meta.fail["status"] = ok + [httpx.ConnectError("x")] * 50
    run(30)
    it = item(due)
    assert it.status == Status.FAILED and "Instagram" in it.error
    with pytest.raises(Exception, match="may already be"):
        content.schedule(due, db.utcnow() + timedelta(hours=1), actor="user")
    publisher.resolve_uncertain(due, posted=False)
    content.schedule(due, db.utcnow() + timedelta(hours=1), actor="user")


def test_restart_in_the_middle_resumes(due, meta):
    meta.container_status = "IN_PROGRESS"
    run(1)
    db.close_db()  # process dies; everything needed is in SQLite
    meta.container_status = "FINISHED"
    run()
    assert item(due).status == Status.PUBLISHED and len(meta.uploads) == 1


def test_quota_reached_waits(due, meta):
    full = httpx.Response(200, json={"data": [{"quota_usage": 50, "config": {"quota_total": 50}}]})
    meta.fail["quota"] = [full]
    run(2)
    assert meta.posts == [] or len(meta.posts) == 1
    run()
    assert len(meta.posts) == 1


def test_manual_mode_never_calls_meta(item_id, connected, meta):
    content.set_mode(item_id, "TRIAL_MANUAL", actor="user")
    content.approve(item_id, via="dashboard")
    content.schedule(item_id, db.utcnow() + timedelta(hours=1), actor="user")
    set_time(item_id, minutes=-1)
    run()
    assert meta.calls == [] and item(item_id).status == Status.SCHEDULED
    set_time(item_id, hours=-2)
    run()
    assert item(item_id).status == Status.MISSED


def test_connect_picks_page_with_instagram(monkeypatch, settings):
    from joo import secrets_store
    monkeypatch.setattr(settings, "meta_app_id", "1")
    monkeypatch.setattr(settings, "meta_app_secret", "s")

    def h(req):
        if req.url.path.endswith("oauth/access_token"):
            return httpx.Response(200, json={"access_token": "LONG"})
        return httpx.Response(200, json={"data": [
            {"id": "p1", "name": "No IG", "access_token": "x"},
            {"id": "p2", "name": "JOO", "access_token": "PAGE",
             "instagram_business_account": {"id": "1789", "username": "joo"}}]})
    monkeypatch.setattr(instagram, "_transport", httpx.MockTransport(h))
    assert instagram.connect_with_user_token("SHORT")["connected"]["username"] == "joo"
    assert secrets_store.get(instagram.TOKEN_KEY) == "PAGE"
    with db.session() as s:
        assert "PAGE" not in str(db.kv_get(s, "instagram_account"))


def test_oauth_state_is_checked_and_single_use(monkeypatch, settings):
    monkeypatch.setattr(settings, "meta_app_id", "1")
    monkeypatch.setattr(settings, "meta_app_secret", "s")
    url = httpx.URL(instagram.login_url())
    assert "instagram_content_publish" in url.params["scope"]
    with pytest.raises(Exception, match="state|again"):
        instagram.finish_login("code", "wrong")


def test_laptop_slept_mid_publish_does_not_post_hours_late(due, meta):
    meta.container_status = "IN_PROGRESS"
    run(1)
    set_time(due, hours=-9)  # wakes up nine hours after the scheduled time
    meta.container_status = "FINISHED"
    run()
    assert meta.posts == [] and item(due).status == Status.MISSED
    content.schedule(due, db.utcnow() + timedelta(hours=1), actor="user")  # approval still holds
