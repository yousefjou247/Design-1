"""Command line: python -m joo <command>"""
from __future__ import annotations

import argparse
import json
import sys
import threading
import webbrowser
from pathlib import Path

from .errors import JooError


def run(args) -> None:
    import socket

    import uvicorn

    from . import logs
    from .config import get_settings
    from .db import lock
    from .server import create_app

    cfg = get_settings()
    logs.setup("app")
    with lock("backend") as free:
        if not free:
            raise JooError(f"JOO Social AI is already running at {cfg.base_url}")
    with socket.socket() as probe:
        if probe.connect_ex(("127.0.0.1", cfg.port)) == 0:
            raise JooError(f"Port {cfg.port} is used by another program. Set a different JOO_PORT in .env.")
    print(f"\n  JOO SOCIAL AI  ->  {cfg.base_url}\n  Press Ctrl+C to stop.\n", file=sys.stderr)
    if not args.no_browser:
        threading.Timer(1.5, webbrowser.open, [cfg.base_url]).start()
    uvicorn.run(create_app(), host="127.0.0.1", port=cfg.port, log_config=None, access_log=False)


def doctor(args) -> None:
    from . import health
    from .config import PROJECT_ROOT

    h = health.report()
    rows = [("Python 3.11+", sys.version_info >= (3, 11), sys.version.split()[0]),
            ("FFmpeg", h["ffmpeg"] and h["ffprobe"], "required: see INSTALLATION_GUIDE.md"),
            ("Database", True, h["data_dir"]), (".env file", (PROJECT_ROOT / ".env").exists(), "copy .env.example"),
            ("Google Drive", h["drive"]["connected"], "optional: GOOGLE_DRIVE_SETUP.md"),
            ("Instagram", h["instagram"]["connected"], "optional: INSTAGRAM_SETUP.md"),
            ("App running", h["scheduler_running"], "needed for sync and scheduling")]
    for name, ok, note in rows:
        print(f"[{'OK' if ok else '--'}] {name:<14} {note}")
    print(f"\nPublishing to Instagram: {'ON' if h['publishing_enabled'] else 'OFF'}")


def backup_cmd(args) -> None:
    from . import backup

    print("Backup saved:", backup.create())


def restore_cmd(args) -> None:
    from . import backup

    print("Restored. The previous database was saved as", backup.restore(args.file))


def connect_drive(args) -> None:
    from . import drive

    drive.connect()
    print("Google Drive connected.")


def sync_cmd(args) -> None:
    from . import drive, library

    print(json.dumps(drive.sync(), indent=2, ensure_ascii=False))
    library.process_pending()


def claude_config(args) -> None:
    from . import desktop

    if args.install:
        print(f"Added to {desktop.install()}\nQuit Claude Desktop completely and open it again.")
    else:
        print(json.dumps({"mcpServers": {desktop.NAME: desktop.entry()}}, indent=2))


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles
    p = argparse.ArgumentParser(prog="python -m joo", description="JOO Social AI")
    sub = p.add_subparsers(required=True)
    c = sub.add_parser("run", help="start the app and dashboard")
    c.add_argument("--no-browser", action="store_true")
    c.set_defaults(fn=run)
    for name, fn, text in (("doctor", doctor, "check the installation"), ("backup", backup_cmd, "back up the database"),
                           ("connect-drive", connect_drive, "sign in to Google Drive"),
                           ("sync", sync_cmd, "sync Google Drive once")):
        sub.add_parser(name, help=text).set_defaults(fn=fn)
    c = sub.add_parser("restore", help="restore a database backup")
    c.add_argument("file", type=Path)
    c.set_defaults(fn=restore_cmd)
    c = sub.add_parser("claude-config", help="show or install the Claude Desktop setup")
    c.add_argument("--install", action="store_true")
    c.set_defaults(fn=claude_config)
    args = p.parse_args()
    try:
        args.fn(args)
    except JooError as e:
        print(f"\nERROR: {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
