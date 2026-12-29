@echo off
rem JOO Social AI installer for Windows. Free tools only.
setlocal
cd /d "%~dp0"
set "PY="
set "MISSING="

for %%V in (3.13 3.12 3.11 3) do (
  if not defined PY py -%%V -c "import sys; sys.exit(sys.version_info < (3, 11))" >nul 2>&1 && set "PY=py -%%V"
)
if not defined PY python -c "import sys; sys.exit(sys.version_info < (3, 11))" >nul 2>&1 && set "PY=python"

if not defined PY (
  echo [MISSING] Python 3.11 or newer.
  echo           Run:  winget install Python.Python.3.13
  echo           or download it from https://www.python.org/downloads/
  set "MISSING=1"
)
where ffmpeg >nul 2>&1 && where ffprobe >nul 2>&1
if errorlevel 1 (
  echo [MISSING] FFmpeg.
  echo           Run:  winget install Gyan.FFmpeg
  set "MISSING=1"
)
if defined MISSING (
  echo.
  echo Install the items above, open a NEW Command Prompt, then run this file again.
  if not defined CI pause
  exit /b 1
)

echo Installing packages, this takes a few minutes the first time...
if not exist ".venv\Scripts\python.exe" %PY% -m venv .venv || goto :failed
".venv\Scripts\python.exe" -m pip install --quiet --disable-pip-version-check -r requirements.txt || goto :failed
if not exist .env (
  copy /y .env.example .env >nul
  echo Created .env
)
".venv\Scripts\python.exe" -m joo doctor || goto :failed
echo.
echo Done. Start the app with:            run_windows.bat
echo Connect Claude Desktop with:         .venv\Scripts\python.exe -m joo claude-config --install
if not defined CI pause
exit /b 0

:failed
echo.
echo Installation failed. See TROUBLESHOOTING.md.
if not defined CI pause
exit /b 1
