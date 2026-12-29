# Google Drive setup

Free, and no credit card. You create your own private Google app, so only you have access. Google sometimes renames these menus.

1. Open https://console.cloud.google.com and create a project named `JOO Social AI`. Skip any free trial or billing offer.
2. Go to **APIs & Services > Library**, find **Google Drive API** and click **Enable**.
3. Go to **Google Auth Platform** (or **OAuth consent screen**) and set it up: any app name, your email, audience **External**.
4. Under **Audience**, click **Publish app** so the status is **In production**. If you leave it in **Testing**, add yourself as a test user, and know that Google ends the connection every 7 days.
5. Under **Clients** (or **Credentials**), create an **OAuth client ID** of type **Desktop app** and download the JSON file.
6. Rename it to `google_client_secret.json` and put it in `data/secrets/` inside the project.
7. In the dashboard open **Settings > Connect Google Drive**. Google warns that the app isn't verified. It is your own app: click **Advanced > Go to JOO Social AI**, then tick the Drive permission.

Don't send that JSON file to anyone or paste it into a chat.

JOO creates `JOO Social AI` with folders `01_INBOX` to `06_FAILED` in My Drive. If you already have a folder with that name in My Drive, it uses it. Put videos in `01_INBOX`. JOO checks every 10 minutes, or when you click **Sync**.

## What JOO can access

Moving files between the folders needs Google's full Drive permission, because Google has no narrower permission that covers files you uploaded yourself. JOO only works inside its own folder and has no code that deletes files.

To give read-only access, set `JOO_DRIVE_MOVE_FILES=false` in `.env`, create `JOO Social AI/01_INBOX` yourself, and connect again. Videos then stay in `01_INBOX`, and statuses appear only in the dashboard.

## Which folder means what

| Folder | Status in JOO |
|---|---|
| `01_INBOX` | Not picked up yet. Duplicates also stay here. |
| `02_PROCESSING` | New, processing |
| `03_PENDING_APPROVAL` | Needs a caption, waiting for approval |
| `04_APPROVED` | Approved, scheduled, publishing, missed |
| `05_PUBLISHED` | Published |
| `06_FAILED` | Failed, rejected |

The folders follow the dashboard. Moving files by hand does not change a status.

Sources: [OAuth token expiry](https://developers.google.com/identity/protocols/oauth2), [Drive permissions](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [unverified apps](https://support.google.com/cloud/answer/13464323)
