import json
import logging
import sys

import pytest

from joo import backup, content, db, desktop, secrets_store
from joo.db import Approval, ContentItem, Status
from joo.errors import JooError


def test_backup_restore_roundtrip_drops_approvals(item_id, connected):
    from datetime import timedelta
    content.approve(item_id, via="dashboard")
    content.schedule(item_id, db.utcnow() + timedelta(hours=5), actor="user")
    path = backup.create()
    content.edit(item_id, {"caption": "بعد الباك اب"}, actor="user")
    backup.restore(path)
    d = content.detail(item_id)
    assert d["version"]["number"] == 1
    # An old database must never be able to publish on its own.
    assert d["status"] == "PENDING_APPROVAL" and not d["approved"]


def test_restore_refuses_garbage(tmp_path, item_id):
    p = tmp_path / "x.db"
    p.write_text("nope")
    with pytest.raises(JooError):
        backup.restore(p)
    assert content.detail(item_id)["status"] == "PENDING_APPROVAL"


def test_restore_refused_while_running(item_id):
    path = backup.create()
    with db.lock("backend"):
        with pytest.raises(JooError, match="Stop"):
            backup.restore(path)


def test_secret_file_is_private(settings):
    secrets_store.put("k", "v")
    f = settings.secrets_dir / "k.secret"
    assert secrets_store.get("k") == "v"
    if sys.platform != "win32":  # Windows protects the user profile with ACLs instead
        assert f.stat().st_mode & 0o077 == 0
    secrets_store.delete("k")
    assert secrets_store.get("k") is None


def test_logs_redact_tokens():
    from joo.logs import Redact
    r = logging.LogRecord("x", 20, "", 1, "GET ?access_token=%s&x=1 Authorization: OAuth %s", ("EAAB123", "ZZZ9"), None)
    out = Redact(logging.Formatter("%(message)s")).format(r)
    assert "EAAB123" not in out and "ZZZ9" not in out


def test_exception_text_is_redacted():
    from joo.logs import Redact
    try:
        raise ValueError("url?access_token=EAAB123")
    except ValueError:
        r = logging.LogRecord("x", 40, "", 1, "bad", (), sys.exc_info())
    assert "EAAB123" not in Redact(logging.Formatter("%(message)s")).format(r)


def test_claude_config_is_merged_not_replaced(tmp_path):
    f = tmp_path / "claude_desktop_config.json"
    f.write_text(json.dumps({"theme": "dark", "mcpServers": {"other": {"command": "x"}}}))
    desktop.install(f)
    c = json.loads(f.read_text())
    assert c["theme"] == "dark" and set(c["mcpServers"]) == {"other", "joo-social-ai"}
    assert list(tmp_path.glob("*.backup*"))


def test_broken_claude_config_is_left_alone(tmp_path):
    f = tmp_path / "claude_desktop_config.json"
    f.write_text("{oops")
    with pytest.raises(JooError):
        desktop.install(f)
    assert f.read_text() == "{oops"


def test_lock_is_exclusive():
    with db.lock("a") as one, db.lock("a") as two:
        assert one and not two
    with db.lock("a") as again:
        assert again
