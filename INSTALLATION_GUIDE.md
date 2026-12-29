# Installation

You need Python 3.11+ and FFmpeg. Both are free. Git is only needed if you want to update with `git pull`.

## Windows

1. Install Python and FFmpeg in Command Prompt, if you don't have them:

   ```
   winget install Python.Python.3.13
   ```
   ```
   winget install Gyan.FFmpeg
   ```
2. Download the project to a permanent folder, such as `C:\JOO`. Avoid OneDrive folders: syncing can lock the database.
3. Double-click `install_windows.bat`. If something is missing it tells you what to run.
4. Double-click `run_windows.bat`. The dashboard opens at http://127.0.0.1:8000.

## macOS

1. Install [Homebrew](https://brew.sh), then:

   ```bash
   brew install python@3.13 ffmpeg
   ```
2. Download the project to a permanent folder outside iCloud Drive.
3. In Terminal, inside that folder:

   ```bash
   ./install_mac.sh
   ```
   ```bash
   ./run_mac.sh
   ```

## Settings

The installer creates `.env`. Each value is explained inside it. Restart the app after changing it. Never share `.env` or the `data` folder, and never commit them.

## Updating

Stop the app, run `git pull`, then run the installer again. Your `.env` and `data` folder stay as they are.

## Uninstalling

Remove `joo-social-ai` from Claude Desktop's config, then delete the project folder. This deletes the local videos and history in `data`, so copy that folder first if you want to keep them. Files in Google Drive are not affected. Disconnect Drive and Instagram in Settings first to remove the tokens from your system keychain.
