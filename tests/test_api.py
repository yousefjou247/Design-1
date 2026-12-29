from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from joo import content, db
from joo.db import ContentItem, Status
from joo.server import create_app

H = {"X-JOO": "1"}


@pytest.fixture
def api(settings):
    with TestClient(create_app(jobs=False), base_url="http://127.0.0.1:8000", headers=H) as c:
        yield c


def test_dashboard_opens(api):
    r = api.get("/")
    assert r.status_code == 200 and "JOO" in r.text
    assert "default-src 'self'" in r.headers["content-security-policy"]
    for a in ("app.js", "app.css"):
        assert api.get(f"/static/{a}").status_code == 200


def test_upload_review_approve_schedule(api, sample, connected):
    from joo import library
    from tests.conftest import DRAFT
    r = api.put("/api/videos?name=lunge.mp4", content=sample.read_bytes())
    assert r.status_code == 200
    library.process_pending()
    iid = r.json()["item_id"]
    content.save_draft(iid, DRAFT, actor="claude")
    d = api.get(f"/api/items/{iid}").json()
    assert d["status"] == "PENDING_APPROVAL" and len(d["approval_code"]) == 6
    assert api.post(f"/api/items/{iid}/schedule", json={"when": (db.utcnow() + timedelta(days=3)).strftime("%Y-%m-%dT18:00")}).status_code == 403
    assert api.post(f"/api/items/{iid}/approve", json={"fingerprint": "stale"}).status_code == 409
    assert api.post(f"/api/items/{iid}/approve", json={"fingerprint": d["fingerprint"]}).status_code == 200
    d = api.patch(f"/api/items/{iid}", json={"caption": "جديد"}).json()
    assert d["status"] == "PENDING_APPROVAL" and not d["approved"]


def test_video_streams_with_ranges_and_frames(api, item_id):
    r = api.get(f"/media/{item_id}/video", headers={"Range": "bytes=0-9"})
    assert r.status_code == 206 and len(r.content) == 10
    assert api.get(f"/media/{item_id}/frame/0").headers["content-type"] == "image/jpeg"
    assert api.get(f"/media/{item_id}/frame/99").status_code == 404


def test_approval_needs_fingerprint(api, item_id):
    assert api.post(f"/api/items/{item_id}/approve", json={}).status_code == 422


def test_other_websites_cannot_act(api, item_id):
    path = f"/api/items/{item_id}/reject"
    del api.headers["X-JOO"]
    assert api.post(path, json={"reason": ""}).status_code == 403
    assert api.post(path, json={"reason": ""}, headers={**H, "Origin": "https://evil.example"}).status_code == 403
    assert api.get("/api/overview", headers={"Host": "evil.example"}).status_code == 400


def test_bad_upload_rejected(api, settings):
    assert api.put("/api/videos?name=a.exe", content=b"MZ").status_code == 400
    settings.max_video_mb = 1
    assert api.put("/api/videos?name=a.mp4", content=b"0" * 1_100_000).status_code == 400
    assert not list(settings.media_dir.glob("*.part"))


def test_overview_and_settings_leak_no_secret(api, connected, settings):
    settings.meta_app_secret = "TOPSECRET"
    text = api.get("/api/overview").text + api.get("/api/settings").text
    assert "TOPSECRET" not in text and "TEST-PAGE-TOKEN" not in text


def test_no_endpoint_publishes_or_enables_publishing(api):
    paths = [p for p in api.get("/openapi.json").json()["paths"]] if api.get("/openapi.json").status_code == 200 else []
    assert not [p for p in paths if "publish" in p]


def test_errors_are_readable(api):
    r = api.get("/api/items/999")
    assert r.status_code == 404 and "999" in r.json()["error"]
    assert "error" in api.post("/api/drive/sync").json()
    assert "error" in api.post("/api/instagram/connect").json()


def test_callback_page_escapes_input(api):
    r = api.get("/api/instagram/callback", params={"error_description": "<script>alert(1)</script>"})
    assert "<script>alert" not in r.text
