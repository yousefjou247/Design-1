"""Background jobs. The schedule itself lives in SQLite, so restarts lose nothing."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta

from apscheduler.schedulers.background import BackgroundScheduler

from . import backup, drive, library, publisher
from .config import get_settings
from .db import kv_set, session, utcnow
from .errors import JooError

log = logging.getLogger(__name__)


def beat() -> None:
    with session() as s:
        kv_set(s, "heartbeat", utcnow().isoformat())


def drive_job() -> None:
    if not drive.is_connected():
        return
    try:
        drive.sync()
    except JooError as e:
        log.warning("Drive sync: %s", e)
        with session() as s:
            kv_set(s, "drive_error", str(e))


def start() -> BackgroundScheduler:
    sch = BackgroundScheduler(timezone="UTC", job_defaults={"coalesce": True, "max_instances": 1,
                                                            "misfire_grace_time": None})
    now = datetime.now().astimezone()
    for fn, every in ((beat, timedelta(seconds=30)), (publisher.tick, timedelta(seconds=20)),
                      (library.process_pending, timedelta(seconds=15)),
                      (drive_job, timedelta(minutes=get_settings().drive_poll_minutes)),
                      (backup.daily, timedelta(hours=1))):
        sch.add_job(fn, "interval", seconds=every.total_seconds(), next_run_time=now, id=fn.__name__)
    sch.start()
    return sch
