# Troubleshooting

Start with `python -m joo doctor`. Logs are in `data/logs/` (`app.log`, `mcp.log`). Tokens are hidden in them.

| Problem | Fix |
|---|---|
| Installer says FFmpeg is missing after installing it | Open a new Command Prompt or Terminal and try again |
| "Port 8000 is used by another program" | Set `JOO_PORT=8010` in `.env`. Update the Meta redirect address to match. |
| "Already running" | Another JOO window is open. Use it or close it. |
| Claude does not show the JOO tools | Quit Claude Desktop from the tray icon, not just the window. Then check **Settings > Developer** for an error. If you moved the project folder, run `claude-config --install` again. |
| Claude says a video is not processed | The JOO app has to be running |
| Google Drive disconnects every week | Your Google app is in Testing. Publish it (step 4 in GOOGLE_DRIVE_SETUP.md) and reconnect. |
| Google says "Access blocked" | Add yourself as a test user or publish the app, and check that the Drive API is enabled |
| A Drive video does not arrive | It must be directly in `01_INBOX`, not a subfolder or shortcut. Open Settings to see file errors. |
| "No Facebook Page with a linked Instagram account" | Link the Page to a Professional account, then reconnect and select both when Meta asks |
| "Instagram access was refused" | Reconnect in Settings. This happens after a password change. |
| Video does not meet Instagram's specs | Open it and click **Create an Instagram-ready copy** |
| iPhone HDR video looks pale after conversion | Conversion is standard range. Export in SDR from your editing app instead. |
| Post marked **Missed** | The computer was off, the app was closed, or publishing is off. The Reel page says which. Pick a new time. |
| "It is not clear whether this was posted" | Look at your profile, then click the matching button on the Reel page |
| "Already published to this account" | JOO never posts the same video twice to one account |
| Video preview is black | Some browsers cannot play HEVC. The file is fine. Try Edge or Safari, or VLC. |
| Database problem | Stop JOO, quit Claude Desktop, then `python -m joo restore data/backups/<file>` |
