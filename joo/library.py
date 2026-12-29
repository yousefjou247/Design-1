"""Local video library: import, duplicate detection, processing."""
from __future__ import annotations

import logging
import re
import shutil
from pathlib import Path

from sqlalchemy import select

from . import video as videolib
from .config import get_settings
from .content import _editable, _item, file_sha256, recheck_approval
from .db import ContentItem, Status, Video, lock, log_event, session
from .errors import Conflict, JooError

log = logging.getLogger(__name__)
EXTENSIONS = {".mp4", ".mov", ".m4v", ".mkv", ".webm"}


def clean_name(name: str) -> str:
    name = re.split(r"[\\/]", name)[-1]
    return re.sub(r"[\x00-\x1f]", "", name)[:300] or "video"


def check_type(name: str) -> str:
    ext = Path(name).suffix.lower()
    if ext not in EXTENSIONS:
        raise JooError(f"{clean_name(name)}: not a supported video type ({', '.join(sorted(EXTENSIONS))}).")
    return ext


def check_size(size: int) -> None:
    s = get_settings()
    if size > s.max_video_mb * 1_000_000:
        raise JooError(f"File is {size / 1e6:.0f} MB. The limit is {s.max_video_mb} MB (JOO_MAX_VIDEO_MB).")
    if shutil.disk_usage(s.data_dir).free < size + 1_000_000_000:
        raise JooError("Less than 1 GB of disk space would be left. Free some space first.")


def register(tmp: Path, name: str, *, source: str, drive_file_id: str | None = None,
             drive_md5: str | None = None, drive_folder: str | None = None) -> int:
    """Take ownership of a finished temp file. Content already in the library is recorded
    as a duplicate and not stored twice."""
    name = clean_name(name)
    ext = check_type(name)
    digest, size = file_sha256(tmp), tmp.stat().st_size
    with session() as s:
        original = s.scalars(select(Video).where(Video.sha256 == digest, Video.duplicate_of_id.is_(None))).first()
        v = Video(source=source, drive_file_id=drive_file_id, drive_md5=drive_md5, drive_folder=drive_folder,
                  original_name=name, sha256=digest, size=size)
        s.add(v)
        s.flush()
        if original:
            v.duplicate_of_id = original.id
            log_event(s, "duplicate_skipped", "system", f"{name} is the same video as {original.original_name}",
                      original.item.id if original.item else None)
            tmp.unlink()
            return v.id
        folder = get_settings().media_dir / str(v.id)
        folder.mkdir(parents=True, exist_ok=True)
        shutil.move(tmp, folder / f"original{ext}")
        v.path = f"{v.id}/original{ext}"
        item = ContentItem(video_id=v.id)
        s.add(item)
        s.flush()
        log_event(s, "video_added", "system", f"{name} ({source})", item.id)
        return v.id


def import_local(path: Path, name: str) -> int:
    check_type(name)
    check_size(Path(path).stat().st_size)
    tmp = get_settings().media_dir / f"import-{id(path)}.part"
    shutil.copyfile(path, tmp)
    try:
        return register(tmp, name, source="local")
    finally:
        tmp.unlink(missing_ok=True)


def process_pending() -> int:
    """Analyse every waiting video. Work interrupted by a crash is picked up again."""
    done = 0
    with lock("processing") as mine:
        if not mine:
            return 0
        with session() as s:  # we hold the lock, so nobody is really working on these
            ids = list(s.scalars(select(ContentItem.id).where(
                ContentItem.status.in_([Status.NEW, Status.PROCESSING])).order_by(ContentItem.id)))
        for item_id in ids:
            with session() as s:
                item = s.get(ContentItem, item_id)
                item.status = Status.PROCESSING
                video_id, path = item.video_id, get_settings().media_dir / item.video.path
            try:
                meta = videolib.probe(path)
                frames = videolib.extract_keyframes(path, path.parent / "frames")
                with session() as s:
                    v = s.get(Video, video_id)
                    v.meta, v.keyframes, v.compliance = meta, frames, videolib.instagram_problems(meta)
                    v.item.status, v.item.error, v.item.generation_requested = Status.DRAFT, None, True
                    log_event(s, "video_processed", "system", f"{meta['duration']}s, {len(frames)} frames", item_id)
                done += 1
            except Exception as e:
                log.exception("Processing failed for item %s", item_id)
                with session() as s:
                    item = s.get(ContentItem, item_id)
                    item.status = Status.FAILED
                    item.error = str(e) if isinstance(e, JooError) else f"Processing error: {type(e).__name__}"
                    log_event(s, "processing_failed", "system", item.error, item_id)
    return done


def retry_processing(item_id: int) -> None:
    with session() as s:
        item = _item(s, item_id)
        if item.status != Status.FAILED or item.video.keyframes:
            raise Conflict("Only videos whose processing failed can be processed again.")
        item.status, item.error = Status.NEW, None
        log_event(s, "processing_retry", "user", "", item_id)


def make_instagram_copy(item_id: int) -> None:
    """Create a spec-compliant copy. The original is never touched. The copy is what
    gets posted, so any earlier approval is dropped."""
    with session() as s:
        item = _editable(s, item_id)
        if not item.video.compliance:
            raise Conflict("This video already meets Instagram's specs.")
        src = get_settings().media_dir / item.video.path
        video_id = item.video_id
    with lock(f"convert-{video_id}") as mine:
        if not mine:
            raise Conflict("This video is already being converted.")
        dst = src.parent / "instagram.mp4"
        fresh = src.parent / "instagram-new.mp4"
        videolib.convert_for_instagram(src, fresh)
        digest = file_sha256(fresh)
        with session() as s:
            item = _editable(s, item_id)
            fresh.replace(dst)
            item.video.publish_path, item.video.publish_sha256 = f"{video_id}/instagram.mp4", digest
            item.video.compliance = []
            log_event(s, "instagram_copy_created", "user", "", item_id)
            recheck_approval(s, item)
