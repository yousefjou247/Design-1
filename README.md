# JOO Social AI

A local assistant for Instagram Reels. It collects your videos from Google Drive, prepares them, lets Claude Desktop write Egyptian Arabic captions, waits for your approval, then schedules and publishes through Meta's official API.

It runs on your computer. There is no server, hosting, domain or AI API key to pay for.

## Start

1. [Install](INSTALLATION_GUIDE.md)
2. [Connect Claude Desktop](CLAUDE_DESKTOP_SETUP.md)
3. [Connect Google Drive](GOOGLE_DRIVE_SETUP.md) (optional: you can add videos from your computer)
4. [Connect Instagram](INSTAGRAM_SETUP.md) (optional: you can post by hand and keep the history here)

| | Windows | macOS |
|---|---|---|
| Start | `run_windows.bat` | `./run_mac.sh` |
| Stop | Ctrl+C in that window | Ctrl+C in that window |
| Dashboard | http://127.0.0.1:8000 | http://127.0.0.1:8000 |

## How a Reel moves through it

1. A video lands in `01_INBOX` in Drive, or you add it in the dashboard.
2. JOO downloads it, skips duplicates, reads its technical data and picks 8 frames.
3. You tell Claude Desktop: *"Check JOO for new videos and write the captions."* Claude looks at the frames, writes the draft and saves it.
4. You review, edit and approve in the dashboard.
5. You pick a time. JOO publishes then, if the computer is on, the app is running and publishing is switched on.

## Approval

Approval belongs to the exact video file, caption, CTA, hashtags, cover frame, account and posting method. Changing any of them cancels it. JOO checks again when you schedule, when publishing starts, and right before the post goes live.

- Moving a file to `04_APPROVED` in Drive approves nothing. JOO moves it back.
- Claude cannot approve by itself. It needs a 6-digit code that only the dashboard shows, and the code changes with the content.
- Publishing is off until you set `JOO_PUBLISHING_ENABLED=true` in `.env`.

This stops accidents and an over-eager assistant. It is not a barrier against someone, or an AI agent, that has full control of your computer.

## What the limits are

| | |
|---|---|
| Standard Reels | Sent straight from your computer with Meta's resumable upload. No hosting needed. |
| Trial Reels | **Not published automatically.** Meta's API supports them only for videos on a public URL. JOO tracks them and gives you the caption and file to post from your phone. |
| Custom cover image | Needs a public URL too. JOO uses a frame of the video as the cover. |
| Pinned comment | JOO suggests the text. You post and pin it in the app. |
| Video understanding | Claude sees still frames. It cannot hear the audio or see between frames. |
| Style and science checks | The warnings catch risky wording. They cannot tell whether a claim is true. You are the last check. |
| Computer off | Nothing is posted. More than 15 minutes late becomes **Missed**, and you choose a new time. |

## Commands

Use `.venv\Scripts\python.exe` on Windows and `.venv/bin/python` on macOS.

| Command | |
|---|---|
| `python -m joo doctor` | Check the installation |
| `python -m joo sync` | Sync Drive once |
| `python -m joo backup` | Back up the database (also automatic, daily, last 14 kept) |
| `python -m joo restore <file>` | Restore. Stop JOO and quit Claude Desktop first. Approvals are cleared so nothing posts twice. |
| `python -m joo claude-config` | Show the Claude Desktop settings |

## Storage

About 500 MB for the program, plus your videos. Each video is kept in full with about 1 MB of frames, and a second copy (up to 300 MB) only if you create an Instagram-ready version. As a guide, 100 Reels of 100 MB need about 10 GB. Nothing is deleted automatically.

## Code map

| File | |
|---|---|
| `joo/content.py` | Versions, approval, scheduling. The rules live here. |
| `joo/publisher.py`, `instagram.py` | Restart-safe publishing, Meta API |
| `joo/drive.py`, `library.py`, `video.py` | Drive sync, import, FFmpeg and OpenCV |
| `joo/mcp_server.py` | Tools for Claude Desktop |
| `joo/writing.py`, `prompts/style_guide.md` | Draft format, checks, and the JOO voice (edit this file to tune it) |
| `joo/server.py`, `static/` | API and dashboard |
| `joo/db.py` | Models. SQLite now. PostgreSQL would need the `BEGIN IMMEDIATE` locking replaced with row locks. |

To add another AI provider, read a brief from `writing.py` and call `content.save_draft`.

Tests: `pip install -r requirements-dev.txt`, then `python -m pytest`. They use real video files. Google and Meta are simulated, and only in `tests/`.
