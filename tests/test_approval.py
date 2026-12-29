from datetime import timedelta

import pytest

from joo import content, db
from joo.db import Approval, ContentItem, Status, Video
from joo.errors import ApprovalRequired, Conflict, JooError


def status(i):
    with db.session() as s:
        return s.get(ContentItem, i).status


def soon(h=2):
    return db.utcnow() + timedelta(hours=h)


def test_draft_waits_for_approval(item_id):
    assert status(item_id) == Status.PENDING_APPROVAL


def test_cannot_schedule_unapproved(item_id, connected):
    with pytest.raises(ApprovalRequired):
        content.schedule(item_id, soon(), actor="user")


@pytest.mark.parametrize("change", [
    {"caption": "كابشن جديد"}, {"hashtags": ["#HYROX"]}, {"cta": "تابعني"}, {"thumb_offset_ms": 900}])
def test_editing_posted_content_invalidates_approval(item_id, connected, change):
    content.approve(item_id, via="dashboard")
    content.schedule(item_id, soon(), actor="user")
    content.edit(item_id, change, actor="user")
    assert status(item_id) == Status.PENDING_APPROVAL
    with db.session() as s:
        assert s.query(Approval).one().revoked_at is not None
        assert s.get(ContentItem, item_id).scheduled_at is not None  # date is kept as a plan
    with pytest.raises(ApprovalRequired):
        content.schedule(item_id, soon(), actor="user")


def test_saving_identical_content_keeps_approval(item_id, connected):
    content.approve(item_id, via="dashboard")
    content.edit(item_id, {"cta": "ابعت الفيديو ده لحد بيتمرن معاك"}, actor="user")
    assert status(item_id) == Status.APPROVED


def test_mode_change_invalidates(item_id, connected):
    content.approve(item_id, via="dashboard")
    content.set_mode(item_id, "TRIAL_MANUAL", actor="user")
    assert status(item_id) == Status.PENDING_APPROVAL


def test_account_change_invalidates(item_id, connected):
    content.approve(item_id, via="dashboard")
    with db.session() as s:
        db.kv_set(s, "instagram_account", {"id": "OTHER", "username": "x"})
    with pytest.raises(ApprovalRequired):
        content.schedule(item_id, soon(), actor="user")
    assert status(item_id) == Status.PENDING_APPROVAL


def test_changed_video_file_invalidates(item_id, connected, settings):
    content.approve(item_id, via="dashboard")
    with db.session() as s:
        p = settings.media_dir / s.get(ContentItem, item_id).video.path
    with open(p, "ab") as f:
        f.write(b"tampered")
    with pytest.raises(ApprovalRequired):
        content.schedule(item_id, soon(), actor="user")


def test_setting_status_directly_is_not_approval(item_id, connected):
    with db.session() as s:
        s.get(ContentItem, item_id).status = Status.APPROVED
        s.get(ContentItem, item_id).video.drive_folder = "04_APPROVED"
    with pytest.raises(ApprovalRequired):
        content.schedule(item_id, soon(), actor="user")


def test_claude_needs_the_code_from_the_dashboard(item_id, connected):
    with pytest.raises(ApprovalRequired):
        content.approve_with_code(item_id, "000000x")
    assert status(item_id) == Status.PENDING_APPROVAL
    content.approve_with_code(item_id, content.approval_code(item_id))
    assert status(item_id) == Status.APPROVED


def test_code_dies_when_content_changes(item_id, connected):
    old = content.approval_code(item_id)
    content.edit(item_id, {"caption": "نص تاني خالص"}, actor="claude")
    with pytest.raises(ApprovalRequired):
        content.approve_with_code(item_id, old)


def test_code_guessing_is_blocked(item_id, connected):
    for _ in range(5):
        with pytest.raises(ApprovalRequired):
            content.approve_with_code(item_id, "nope")
    with pytest.raises(ApprovalRequired, match="dashboard"):
        content.approve_with_code(item_id, content.approval_code(item_id))


def test_approving_a_stale_screen_is_refused(item_id, connected):
    seen = content.detail(item_id)["fingerprint"]
    content.edit(item_id, {"caption": "Claude عدل ده في نفس اللحظة"}, actor="claude")
    with pytest.raises(Conflict):
        content.approve(item_id, via="dashboard", expected_fingerprint=seen)


def test_reject_then_cannot_schedule(item_id, connected):
    content.approve(item_id, via="dashboard")
    content.reject(item_id, "مش عاجبني", actor="user")
    assert status(item_id) == Status.REJECTED
    with pytest.raises(ApprovalRequired):
        content.schedule(item_id, soon(), actor="user")


def test_past_date_refused(item_id, connected):
    content.approve(item_id, via="dashboard")
    with pytest.raises(JooError):
        content.schedule(item_id, soon(-1), actor="user")


def test_cancel_schedule_keeps_approval(item_id, connected):
    content.approve(item_id, via="dashboard")
    content.schedule(item_id, soon(), actor="user")
    content.cancel_schedule(item_id, actor="user")
    assert status(item_id) == Status.APPROVED


def test_requesting_new_caption_revokes(item_id, connected):
    content.approve(item_id, via="dashboard")
    content.request_generation(item_id, "أقصر", actor="user")
    assert status(item_id) == Status.DRAFT
    with db.session() as s:
        assert s.get(ContentItem, item_id).generation_requested


def test_published_content_is_locked(item_id):
    with db.session() as s:
        s.get(ContentItem, item_id).status = Status.PUBLISHED
    with pytest.raises(Conflict):
        content.edit(item_id, {"caption": "x"}, actor="user")


def test_limits(item_id):
    with pytest.raises(JooError, match="2200"):
        content.edit(item_id, {"caption": "ا" * 2300}, actor="user")
    with pytest.raises(JooError, match="30"):
        content.edit(item_id, {"hashtags": [f"#t{i}" for i in range(31)]}, actor="user")


def test_hashtags_normalised(item_id):
    content.edit(item_id, {"hashtags": ["HYROX", "#HYROX", " # Zone 2 "]}, actor="user")
    assert content.detail(item_id)["version"]["hashtags"] == ["#HYROX", "#Zone2"]


def test_style_warnings():
    from joo.writing import lint
    w = " ".join(lint({"caption": "الدراسات أثبتت إن ده مضمون 100%", "hashtags": []}))
    assert "source" in w and "guarantee" in w.lower()
    assert any("Arabic" in x for x in lint({"caption": "English only caption", "hashtags": []}))


def test_naive_time_is_cairo(settings):
    # 1 July: Egypt is on summer time (UTC+3)
    assert content.parse_when("2030-07-01T18:00").isoformat() == "2030-07-01T15:00:00+00:00"


def test_manual_mode_records_only_with_approval(item_id, connected):
    content.set_mode(item_id, "TRIAL_MANUAL", actor="user")
    with pytest.raises(ApprovalRequired):
        content.mark_posted_manually(item_id, "https://www.instagram.com/reel/abc/")
    content.approve(item_id, via="dashboard")
    with pytest.raises(JooError):
        content.mark_posted_manually(item_id, "javascript:alert(1)")
    content.mark_posted_manually(item_id, "https://www.instagram.com/reel/abc/")
    assert status(item_id) == Status.PUBLISHED
