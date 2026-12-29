"""Shared fixtures. Videos are REAL files rendered by FFmpeg.
The only fakes in this suite are the remote Google and Meta servers."""
import subprocess

import pytest

from joo import config, db


@pytest.fixture(autouse=True)
def settings(tmp_path, monkeypatch):
    monkeypatch.setitem(config.Settings.model_config, "env_file", None)
    monkeypatch.setenv("JOO_DATA_DIR", str(tmp_path / "data"))
    monkeypatch.setenv("PYTHON_KEYRING_BACKEND", "keyring.backends.fail.Keyring")
    config.get_settings.cache_clear()
    db.close_db()
    s = config.get_settings()
    db.init_db()
    yield s
    db.close_db()
    config.get_settings.cache_clear()


def render(path, *, seconds=4, size="360x640", fps=30, audio=True, color="testsrc2", extra=()):
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", f"{color}=s={size}:r={fps}:d={seconds}"]
    if audio:
        cmd += ["-f", "lavfi", "-i", f"sine=440:d={seconds}", "-c:a", "aac", "-shortest"]
    cmd += ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", *extra, str(path)]
    subprocess.run(cmd, check=True)
    return path


@pytest.fixture(scope="session")
def sample(tmp_path_factory):
    return render(tmp_path_factory.mktemp("v") / "squat.mp4")


DRAFT = dict(
    hook="السكوات مش بيوجع الركبة لوحده", alt_hook="ركبتك بتوجعك في الـ Squat؟",
    caption="ركبتك بتعدي صوابعك في الـ Squat؟ ده طبيعي.\n\nالمهم إن الـ load يزيد بالتدريج.",
    cta="ابعت الفيديو ده لحد بيتمرن معاك", hashtags=["#Squat", "#Biomechanics"],
    technical_terms=["Squat", "load"], cover_headline="الركبة والـ Squat", pinned_comment="إيه أكتر تمرينة بتوجعك؟",
)


@pytest.fixture
def item_id(sample):
    """A processed video with a complete draft waiting for approval."""
    from joo import content, library

    vid = library.import_local(sample, "squat.mp4")
    library.process_pending()
    with db.session() as s:
        iid = s.get(db.Video, vid).item.id
    content.save_draft(iid, DRAFT, actor="claude")
    return iid


@pytest.fixture
def connected(settings):
    """Pretend an Instagram account was connected (test-only)."""
    from joo import instagram, secrets_store

    secrets_store.put(instagram.TOKEN_KEY, "TEST-PAGE-TOKEN")
    with db.session() as s:
        db.kv_set(s, "instagram_account", {"id": "1789", "username": "joo_test", "page_name": "P"})
