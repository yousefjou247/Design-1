"""Google Drive sync. Drive folders mirror the status stored in SQLite, never the other
way round: dragging a file into 04_APPROVED does not approve anything. Files are moved
between folders but never deleted."""
from __future__ import annotations

import hashlib
import json
import logging
import threading
from pathlib import Path

from google.auth.exceptions import GoogleAuthError, RefreshError
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaIoBaseDownload
from sqlalchemy import select

from . import library, secrets_store
from .config import get_settings
from .db import Status, Video, kv_get, kv_set, lock, log_event, session, utcnow
from .errors import Conflict, JooError, NotConnected

log = logging.getLogger(__name__)
TOKEN_KEY = "google_drive_token"
FOLDERS = ["01_INBOX", "02_PROCESSING", "03_PENDING_APPROVAL", "04_APPROVED", "05_PUBLISHED", "06_FAILED"]
FOLDER_FOR = {
    Status.NEW: "02_PROCESSING", Status.PROCESSING: "02_PROCESSING",
    Status.DRAFT: "03_PENDING_APPROVAL", Status.PENDING_APPROVAL: "03_PENDING_APPROVAL",
    Status.APPROVED: "04_APPROVED", Status.SCHEDULED: "04_APPROVED", Status.PUBLISHING: "04_APPROVED",
    Status.MISSED: "04_APPROVED", Status.PUBLISHED: "05_PUBLISHED",
    Status.FAILED: "06_FAILED", Status.REJECTED: "06_FAILED",
}
FOLDER_MIME = "application/vnd.google-apps.folder"


def scopes() -> list[str]:
    base = "https://www.googleapis.com/auth/drive"
    return [base if get_settings().drive_move_files else f"{base}.readonly"]


class DriveClient:
    def __init__(self, service):
        self.files = service.files()

    def _list(self, q: str) -> list[dict]:
        out, token = [], None
        while True:
            r = self.files.list(q=q, pageSize=200, pageToken=token, orderBy="createdTime", spaces="drive",
                                fields="nextPageToken,files(id,name,mimeType,size,md5Checksum)").execute(num_retries=3)
            out += r.get("files", [])
            token = r.get("nextPageToken")
            if not token:
                return out

    def find_folder(self, name: str, parent: str | None) -> str | None:
        safe = name.replace("\\", "\\\\").replace("'", "\\'")
        found = self._list(f"name='{safe}' and mimeType='{FOLDER_MIME}' and trashed=false and "
                           f"'{parent or 'root'}' in parents")
        return found[0]["id"] if found else None

    def create_folder(self, name: str, parent: str | None) -> str:
        body = {"name": name, "mimeType": FOLDER_MIME, "parents": [parent or "root"]}
        return self.files.create(body=body, fields="id").execute()["id"]

    def list_files(self, folder_id: str) -> list[dict]:
        return self._list(f"'{folder_id}' in parents and trashed=false and mimeType!='{FOLDER_MIME}'")

    def download(self, file_id: str, dest: Path) -> None:
        with open(dest, "wb") as f:
            dl = MediaIoBaseDownload(f, self.files.get_media(fileId=file_id), chunksize=16 * 1024 * 1024)
            done = False
            while not done:
                _, done = dl.next_chunk(num_retries=3)

    def move(self, file_id: str, new: str, old: str) -> None:
        self.files.update(fileId=file_id, addParents=new, removeParents=old, fields="id").execute(num_retries=3)


# --- connection --------------------------------------------------------------
_connecting = threading.Lock()


def connect() -> None:
    """Open Google's consent page in your browser and wait for the answer (up to 5 minutes)."""
    path = get_settings().google_client_file
    if not path.exists():
        raise NotConnected(f"Save your Google OAuth client file as {path} first. See GOOGLE_DRIVE_SETUP.md.")
    if not _connecting.acquire(blocking=False):
        raise Conflict("A Google sign-in window is already open.")
    try:
        try:
            flow = InstalledAppFlow.from_client_secrets_file(str(path), scopes())
        except ValueError:
            raise JooError("That is not a Desktop app OAuth client file. See GOOGLE_DRIVE_SETUP.md.") from None
        creds = flow.run_local_server(host="localhost", port=0, timeout_seconds=300, access_type="offline",
                                      prompt="consent", authorization_prompt_message=None)
        granted = getattr(creds, "granted_scopes", None) or creds.scopes or []
        if scopes()[0] not in granted:
            raise JooError("Google Drive permission was not ticked on the consent screen. Connect again and allow it.")
        secrets_store.put(TOKEN_KEY, creds.to_json())
        with session() as s:
            log_event(s, "drive_connected", "user")
            kv_set(s, "drive_error", None)
    except JooError:
        raise
    except Exception as e:
        log.warning("Google sign-in failed: %s", type(e).__name__)
        raise JooError("Google sign-in was not completed. Try again.") from None
    finally:
        _connecting.release()


def connect_in_background() -> None:
    if not get_settings().google_client_file.exists():
        raise NotConnected(f"Save your Google OAuth client file as {get_settings().google_client_file} first. "
                           "See GOOGLE_DRIVE_SETUP.md.")

    def run():
        try:
            connect()
        except JooError as e:
            with session() as s:
                kv_set(s, "drive_error", str(e))

    threading.Thread(target=run, daemon=True).start()


def disconnect() -> None:
    secrets_store.delete(TOKEN_KEY)
    with session() as s:
        log_event(s, "drive_disconnected", "user")


def is_connected() -> bool:
    return secrets_store.get(TOKEN_KEY) is not None


def client() -> DriveClient:
    raw = secrets_store.get(TOKEN_KEY)
    if not raw:
        raise NotConnected("Google Drive is not connected. Connect it in Settings.")
    info = json.loads(raw)
    if scopes()[0] not in (info.get("scopes") or []):
        raise NotConnected("The Drive permission setting changed. Connect Google Drive again.")
    creds = Credentials.from_authorized_user_info(info)
    if not creds.valid:
        try:
            creds.refresh(Request())
        except RefreshError:
            raise NotConnected("Google Drive access expired or was removed. Connect it again in Settings. "
                               "(Weekly expiry means the Google app is still in Testing mode.)") from None
        secrets_store.put(TOKEN_KEY, creds.to_json())
    return DriveClient(build("drive", "v3", credentials=creds, cache_discovery=False, static_discovery=True))


# --- sync ----------------------------------------------------------------------
def _folders(c) -> dict[str, str]:
    cfg = get_settings()
    root = c.find_folder(cfg.drive_root_folder, None)
    if not root:
        if not cfg.drive_move_files:
            raise JooError(f'Create a folder named "{cfg.drive_root_folder}" with "01_INBOX" inside it in Google Drive.')
        root = c.create_folder(cfg.drive_root_folder, None)
    out = {}
    for name in FOLDERS if cfg.drive_move_files else FOLDERS[:1]:
        fid = c.find_folder(name, root)
        if not fid:
            if not cfg.drive_move_files:
                raise JooError(f'Create a folder named "{name}" inside "{cfg.drive_root_folder}" in Google Drive.')
            fid = c.create_folder(name, root)
        out[name] = fid
    return out


def _md5(path: Path) -> str:
    with open(path, "rb") as f:
        return hashlib.file_digest(f, "md5").hexdigest()


def _import(c, f: dict) -> str:
    """Bring one Drive file into the library. Returns 'new' or 'duplicate'."""
    library.check_type(f["name"])
    size, md5 = int(f.get("size") or 0), f.get("md5Checksum")
    with session() as s:
        same = md5 and s.scalars(select(Video).where(Video.drive_md5 == md5, Video.duplicate_of_id.is_(None))).first()
        if same:
            s.add(Video(source="drive", drive_file_id=f["id"], drive_md5=md5, drive_folder="01_INBOX", size=size,
                        original_name=library.clean_name(f["name"]), sha256=same.sha256, duplicate_of_id=same.id))
            log_event(s, "duplicate_skipped", "system", f"{f['name']} is the same video as {same.original_name}",
                      same.item.id if same.item else None)
            return "duplicate"
    library.check_size(size)
    tmp = get_settings().media_dir / f"drive-{hashlib.sha256(f['id'].encode()).hexdigest()[:16]}.part"
    try:
        c.download(f["id"], tmp)
        if tmp.stat().st_size != size or (md5 and _md5(tmp) != md5):
            raise JooError("The download is incomplete. It will be tried again on the next sync.")
        vid = library.register(tmp, f["name"], source="drive", drive_file_id=f["id"], drive_md5=md5,
                               drive_folder="01_INBOX")
    finally:
        tmp.unlink(missing_ok=True)
    with session() as s:
        return "duplicate" if s.get(Video, vid).duplicate_of_id else "new"


def sync(c=None) -> dict:
    """Import new videos from 01_INBOX, then put every known file in the folder that
    matches its status."""
    c = c or client()
    with lock("drive") as mine:
        if not mine:
            raise Conflict("A Drive sync is already running.")
        result = {"new": 0, "duplicates": 0, "moved": 0, "errors": []}
        try:
            folders = _folders(c)
            listing = {name: c.list_files(fid) for name, fid in folders.items()}
            with session() as s:
                known = set(s.scalars(select(Video.drive_file_id).where(Video.drive_file_id.is_not(None))))
                old_errors = kv_get(s, "drive_file_errors", {})
            errors = {}
            for f in listing["01_INBOX"]:
                is_video = f["mimeType"].startswith("video/") or Path(f["name"]).suffix.lower() in library.EXTENSIONS
                if f["id"] in known or not is_video:
                    continue
                try:
                    result["new" if _import(c, f) == "new" else "duplicates"] += 1
                except (JooError, HttpError, OSError) as e:
                    msg = str(e) if isinstance(e, JooError) else f"download failed ({type(e).__name__})"
                    errors[f["id"]] = f"{f['name']}: {msg}"
            result["errors"] = list(errors.values())
            with session() as s:
                for fid, msg in errors.items():
                    if old_errors.get(fid) != msg:  # log each problem once, not on every sync
                        log_event(s, "drive_file_error", "system", msg)
                kv_set(s, "drive_file_errors", errors)
            if get_settings().drive_move_files:
                result["moved"] = _mirror(c, folders, listing)
            with session() as s:
                kv_set(s, "drive_last_sync", {"at": utcnow().isoformat(), **result})
                kv_set(s, "drive_error", None)
        except (HttpError, GoogleAuthError, OSError) as e:
            log.warning("Drive sync failed: %s", type(e).__name__)
            status = getattr(getattr(e, "resp", None), "status", "")
            msg = f"Google Drive could not be reached ({type(e).__name__} {status}).".replace(" )", ")")
            with session() as s:
                kv_set(s, "drive_error", msg)
            raise JooError(msg) from None
    return result


def _mirror(c, folders: dict, listing: dict) -> int:
    where = {f["id"]: name for name, files in listing.items() for f in files}
    with session() as s:
        wanted = {v.drive_file_id: FOLDER_FOR[Status(v.item.status)] for v in s.scalars(
            select(Video).where(Video.drive_file_id.is_not(None))) if v.item}
    moved = 0
    for fid, target in wanted.items():
        current = where.get(fid)
        if current and current != target:  # absent = you moved it elsewhere; leave it alone
            c.move(fid, folders[target], folders[current])
            current = target
            moved += 1
        with session() as s:
            v = s.scalars(select(Video).where(Video.drive_file_id == fid)).one()
            if v.drive_folder != current:
                v.drive_folder = current
    return moved
