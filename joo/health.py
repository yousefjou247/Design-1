from __future__ import annotations

import shutil
from datetime import datetime, timedelta

from .config import get_settings
from .db import kv_get, session, utcnow


def report() -> dict:
    cfg = get_settings()
    from . import drive, secrets_store
    from .instagram import TOKEN_KEY

    with session() as s:
        beat = kv_get(s, "heartbeat")
        account = kv_get(s, "instagram_account")
        out = {
            "drive": {"connected": drive.is_connected(), "client_file_present": cfg.google_client_file.exists(),
                      "last_sync": kv_get(s, "drive_last_sync"), "error": kv_get(s, "drive_error"),
                      "folder": cfg.drive_root_folder, "moves_files": cfg.drive_move_files,
                      "poll_minutes": cfg.drive_poll_minutes},
            "instagram": {"connected": bool(account and secrets_store.get(TOKEN_KEY)), "account": account,
                          "choices": kv_get(s, "instagram_choices") or [],
                          "app_configured": bool(cfg.meta_app_id and cfg.meta_app_secret),
                          "graph_version": cfg.graph_version},
        }
    running = bool(beat) and utcnow() - datetime.fromisoformat(beat) < timedelta(minutes=2)
    return out | {
        "database": "ok", "ffmpeg": bool(shutil.which("ffmpeg")), "ffprobe": bool(shutil.which("ffprobe")),
        "scheduler_running": running,
        "scheduler_note": None if running else "The JOO app is not running, so nothing will sync or publish.",
        "publishing_enabled": cfg.publishing_enabled, "timezone": cfg.timezone,
        "now": utcnow().astimezone(cfg.tz).strftime("%A %Y-%m-%d %H:%M"),
        "missed_grace_minutes": cfg.missed_grace_minutes, "data_dir": str(cfg.data_dir),
        "disk_free_gb": round(shutil.disk_usage(cfg.data_dir).free / 1e9, 1),
        "library_mb": round(sum(p.stat().st_size for p in cfg.media_dir.rglob("*") if p.is_file()) / 1e6, 1),
    }
