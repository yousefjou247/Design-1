# Claude Desktop setup

Claude Desktop does the looking and the writing, so no API key is needed. Your Claude plan's normal usage limits apply.

1. Install Claude Desktop from https://claude.ai/download and open it once.
2. In the project folder, run:

   Windows
   ```
   .venv\Scripts\python.exe -m joo claude-config --install
   ```
   macOS
   ```bash
   .venv/bin/python -m joo claude-config --install
   ```
   This adds JOO to your existing settings and saves a backup of them first.
3. Quit Claude Desktop completely (from the tray or menu bar icon) and open it again.
4. Ask: *"Check JOO system health."*

To do it by hand, run the command without `--install` and copy the result into **Settings > Developer > Edit Config**.

Keep the JOO app running as well. Claude can read and write drafts without it, but new videos, scheduling and publishing depend on it.

## Things to say

- "Check the new videos in my Google Drive."
- "Analyze the latest video and suggest three hooks."
- "Write the caption for this Reel in Egyptian Arabic."
- "Make the caption shorter and change the CTA."
- "Show me what is waiting for approval."
- "Approve number 12, the code is 482913."
- "Schedule it for Friday at 6 PM."
- "What did I publish this month?"
- "Give me five HYROX ideas I haven't covered."

Tell Claude what the video is about when the picture alone doesn't show it. It cannot hear you speaking.

## Tools

| | |
|---|---|
| Videos | `sync_google_drive`, `list_new_videos`, `get_video_details`, `analyze_video`, `save_analysis` |
| Writing | `generate_reel_caption`, `save_draft`, `regenerate_caption`, `edit_caption`, `generate_hashtags`, `generate_content_ideas`, `save_content_ideas` |
| Approval | `list_pending_approvals`, `approve_content` (needs the dashboard code), `reject_content` |
| Schedule | `schedule_reel`, `cancel_schedule`, `get_publishing_status` |
| Other | `get_content_history`, `get_system_health` |

The `generate_` tools give Claude the style guide and context. Claude writes the text and saves it. No tool publishes.

The frames and captions Claude reads are sent to Anthropic like anything else in a Claude chat.
