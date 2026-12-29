#!/usr/bin/env bash
# JOO Social AI installer for macOS (also works on Linux). Free tools only.
set -euo pipefail
cd "$(dirname "$0")"

PY=""
for c in python3.13 python3.12 python3.11 python3; do
  if command -v "$c" >/dev/null && "$c" -c 'import sys; sys.exit(sys.version_info < (3, 11))' 2>/dev/null; then PY="$c"; break; fi
done
missing=0
if [ -z "$PY" ]; then
  echo "[MISSING] Python 3.11 or newer."
  echo "          Install it from https://www.python.org/downloads/ or run: brew install python@3.13"
  missing=1
fi
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  echo "[MISSING] FFmpeg."
  echo "          Run: brew install ffmpeg      (Homebrew is free: https://brew.sh)"
  missing=1
fi
if [ "$missing" = 1 ]; then echo; echo "Install the items above, then run this script again."; exit 1; fi

echo "Using $("$PY" --version). Installing packages, this takes a few minutes the first time..."
[ -x .venv/bin/python ] || "$PY" -m venv .venv
.venv/bin/python -m pip install --quiet --disable-pip-version-check -r requirements.txt
[ -f .env ] || { cp .env.example .env; chmod 600 .env; echo "Created .env"; }
.venv/bin/python -m joo doctor
echo
echo "Done. Start the app with:            ./run_mac.sh"
echo "Connect Claude Desktop with:         .venv/bin/python -m joo claude-config --install"
