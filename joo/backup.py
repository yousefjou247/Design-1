"""Database backup and restore. Videos are not included; back up data/media yourself."""
from __future__ import annotations

import os
import sqlite3
from contextlib import closing
from datetime import datetime
from pathlib import Path

from sqlalchemy import select, update

from .config import get_settings
from .db import Approval, ContentItem, Status, close_db, init_db, lock, log_event, session, utcnow
from .errors import Conflict, JooError

KEEP = 14


def create() -> Path:
    cfg = get_settings()
    init_db()
    dst = cfg.backups_dir / f"joo-{datetime.now():%Y%m%d-%H%M%S-%f}.db"
    with closing(sqlite3.connect(cfg.db_path)) as a, closing(sqlite3.connect(dst)) as b:
        a.backup(b)
    for old in sorted(cfg.backups_dir.glob("joo-*.db"))[:-KEEP]:
        old.unlink()
    return dst


def daily() -> None:
    newest = max((p.stat().st_mtime for p in get_settings().backups_dir.glob("joo-*.db")), default=0)
    if datetime.now().timestamp() - newest > 86400:
        create()


def _check(path: Path) -> None:
    try:
        with closing(sqlite3.connect(f"{path.resolve().as_uri()}?mode=ro", uri=True)) as c:
            ok = c.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
            c.execute("SELECT count(*) FROM content_items")
    except sqlite3.Error:
        ok = False
    if not ok:
        raise JooError("That file is not a healthy JOO backup. Nothing was changed.")


def restore(path: Path) -> Path:
    """Replace the database. Returns the safety copy of what was there before."""
    path = Path(path)
    if not path.is_file():
        raise JooError(f"No such file: {path}")
    _check(path)
    cfg = get_settings()
    with lock("backend") as stopped:
        if not stopped:
            raise Conflict("Stop JOO Social AI and quit Claude Desktop before restoring.")
        tmp = cfg.db_path.with_suffix(".restoring")
        with closing(sqlite3.connect(path)) as a, closing(sqlite3.connect(tmp)) as b:
            a.backup(b)  # copy first: creating the safety backup may prune old files
        safety = create()
        close_db()
        for suffix in ("-wal", "-shm"):
            Path(f"{cfg.db_path}{suffix}").unlink(missing_ok=True)
        os.replace(tmp, cfg.db_path)
        init_db()
        _disarm()
    return safety


def _disarm() -> None:
    """The backup may list posts that have since gone live. Require fresh approval."""
    with session() as s:
        s.execute(update(Approval).where(Approval.revoked_at.is_(None), Approval.consumed_at.is_(None))
                  .values(revoked_at=utcnow(), revoke_reason="Database restored from a backup"))
        for i in s.scalars(select(ContentItem).where(ContentItem.status.in_(
                [Status.APPROVED, Status.SCHEDULED, Status.PUBLISHING, Status.MISSED]))):
            i.status = Status.PENDING_APPROVAL
            i.error = "Restored from a backup. Check it is not already on Instagram, then approve again."
        log_event(s, "database_restored", "user")
