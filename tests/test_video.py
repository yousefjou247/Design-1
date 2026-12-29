import pytest

from joo import content, db, library, video
from joo.db import ContentItem, Status, Video
from joo.errors import JooError
from tests.conftest import render


def test_probe_real_file(sample):
    m = video.probe(sample)
    assert (m["width"], m["height"]) == (360, 640)
    assert m["duration"] == pytest.approx(4, abs=0.2)
    assert m["fps"] == pytest.approx(30) and m["has_audio"] and m["aspect_ratio"] == "9:16"


def test_rotated_phone_video_reports_display_size(tmp_path, sample):
    import subprocess
    out = tmp_path / "rot.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-display_rotation", "90", "-i", str(sample),
                    "-c", "copy", str(out)], check=True)
    m = video.probe(out)
    assert (m["width"], m["height"]) == (640, 360)


def test_keyframes(sample, tmp_path):
    frames = video.extract_keyframes(sample, tmp_path / "f", count=6)
    assert len(frames) == 6 and frames[0]["t"] == 0
    assert [f["t"] for f in frames] == sorted({f["t"] for f in frames})
    assert all((tmp_path / "f" / f["file"]).stat().st_size > 500 for f in frames)


def test_not_a_video(tmp_path):
    p = tmp_path / "fake.mp4"
    p.write_text("hello")
    with pytest.raises(JooError):
        video.probe(p)


def test_silent_video_works(tmp_path):
    p = render(tmp_path / "s.mp4", audio=False, seconds=3)
    assert video.probe(p)["has_audio"] is False


def test_compliance_ok(sample):
    assert video.instagram_problems(video.probe(sample)) == []


def test_compliance_flags_and_fix(tmp_path):
    p = render(tmp_path / "slow.mp4", fps=15, extra=["-movflags", "0"])
    probs = " ".join(video.instagram_problems(video.probe(p)))
    assert "frame rate" in probs and "moov" in probs
    out = tmp_path / "ok.mp4"
    video.convert_for_instagram(p, out)
    assert video.instagram_problems(video.probe(out)) == []


def test_import_and_process(sample):
    vid = library.import_local(sample, "../../evil name.mp4")
    library.process_pending()
    with db.session() as s:
        v = s.get(Video, vid)
        assert ".." not in v.path and v.original_name == "evil name.mp4"
        assert v.item.status == Status.DRAFT and v.item.generation_requested
        assert v.meta and v.keyframes


def test_duplicate_content_is_detected(sample):
    a = library.import_local(sample, "a.mp4")
    b = library.import_local(sample, "b.mp4")
    with db.session() as s:
        assert s.get(Video, b).duplicate_of_id == a
        assert s.query(ContentItem).count() == 1


def test_wrong_type_and_size(tmp_path, sample, settings, monkeypatch):
    t = tmp_path / "x.exe"
    t.write_bytes(b"MZ")
    with pytest.raises(JooError):
        library.import_local(t, "x.exe")
    monkeypatch.setattr(settings, "max_video_mb", 0)
    with pytest.raises(JooError, match="MB"):
        library.import_local(sample, "a.mp4")


def test_corrupt_video_fails_visibly_and_can_retry(tmp_path):
    p = tmp_path / "c.mp4"
    p.write_bytes(b"\0" * 5000)
    vid = library.import_local(p, "c.mp4")
    library.process_pending()
    with db.session() as s:
        it = s.get(Video, vid).item
        assert it.status == Status.FAILED and it.error
        iid = it.id
    library.retry_processing(iid)
    with db.session() as s:
        assert s.get(ContentItem, iid).status == Status.NEW


def test_interrupted_processing_resumes(sample):
    vid = library.import_local(sample, "a.mp4")
    with db.session() as s:
        s.get(Video, vid).item.status = Status.PROCESSING
    library.process_pending()
    with db.session() as s:
        assert s.get(Video, vid).item.status == Status.DRAFT


def test_converting_after_approval_invalidates_it(tmp_path, connected):
    from tests.conftest import DRAFT
    p = render(tmp_path / "slow.mp4", fps=15)
    vid = library.import_local(p, "slow.mp4")
    library.process_pending()
    with db.session() as s:
        iid = s.get(Video, vid).item.id
    content.save_draft(iid, DRAFT, actor="claude")
    with pytest.raises(JooError, match="Instagram"):
        content.approve(iid, via="dashboard")
    content.set_mode(iid, "REEL_MANUAL", actor="user")
    content.approve(iid, via="dashboard")
    library.make_instagram_copy(iid)
    with db.session() as s:
        assert s.get(ContentItem, iid).status == Status.PENDING_APPROVAL
    content.set_mode(iid, "REEL_API", actor="user")
    content.approve(iid, via="dashboard")
