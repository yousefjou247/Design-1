"""Database models. SQLite today; only portable SQLAlchemy types are used."""
from __future__ import annotations

import enum
import sys
from contextlib import contextmanager
from datetime import datetime, timezone

from sqlalchemy import (JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text,
                        UniqueConstraint, create_engine, event)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker
from sqlalchemy.types import TypeDecorator

from .config import get_settings


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class UTCDateTime(TypeDecorator):
    """Aware datetimes in, aware UTC datetimes out, on every backend."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("naive datetime reached the database layer")
        return value.astimezone(timezone.utc).replace(tzinfo=None)

    def process_result_value(self, value, dialect):
        return None if value is None else value.replace(tzinfo=timezone.utc)


class Status(enum.StrEnum):
    NEW = "NEW"
    PROCESSING = "PROCESSING"
    DRAFT = "DRAFT"
    PENDING_APPROVAL = "PENDING_APPROVAL"
    APPROVED = "APPROVED"
    SCHEDULED = "SCHEDULED"
    PUBLISHING = "PUBLISHING"
    PUBLISHED = "PUBLISHED"
    FAILED = "FAILED"
    REJECTED = "REJECTED"
    MISSED = "MISSED"


class Mode(enum.StrEnum):
    REEL_API = "REEL_API"          # published through the official Meta API
    REEL_MANUAL = "REEL_MANUAL"    # you post it by hand, JOO keeps the record
    TRIAL_MANUAL = "TRIAL_MANUAL"  # Trial Reel, posted by hand in the Instagram app

    @property
    def is_manual(self) -> bool:
        return self is not Mode.REEL_API


class Stage(enum.StrEnum):
    """How far one publishing attempt got. Saved BEFORE the matching API call."""

    STARTED = "STARTED"
    CONTAINER_CREATED = "CONTAINER_CREATED"
    UPLOADED = "UPLOADED"
    PUBLISH_REQUESTED = "PUBLISH_REQUESTED"
    PUBLISHED = "PUBLISHED"
    FAILED = "FAILED"


class Base(DeclarativeBase):
    pass


class Video(Base):
    __tablename__ = "videos"
    id: Mapped[int] = mapped_column(primary_key=True)
    source: Mapped[str] = mapped_column(String(20))
    drive_file_id: Mapped[str | None] = mapped_column(String(200), unique=True)
    drive_md5: Mapped[str | None] = mapped_column(String(32), index=True)
    drive_folder: Mapped[str | None] = mapped_column(String(40))
    original_name: Mapped[str] = mapped_column(String(500))
    path: Mapped[str | None] = mapped_column(String(500))  # relative to media_dir
    sha256: Mapped[str | None] = mapped_column(String(64), index=True)
    size: Mapped[int | None] = mapped_column(Integer)
    # Instagram-ready copy, only when the original does not meet Meta's specs.
    publish_path: Mapped[str | None] = mapped_column(String(500))
    publish_sha256: Mapped[str | None] = mapped_column(String(64))
    duplicate_of_id: Mapped[int | None] = mapped_column(ForeignKey("videos.id"))
    meta: Mapped[dict | None] = mapped_column(JSON)
    keyframes: Mapped[list | None] = mapped_column(JSON)
    compliance: Mapped[list | None] = mapped_column(JSON)
    analysis: Mapped[dict | None] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    item: Mapped["ContentItem | None"] = relationship(back_populates="video", uselist=False)

    @property
    def final_path(self) -> str | None:
        return self.publish_path or self.path

    @property
    def final_sha256(self) -> str | None:
        return self.publish_sha256 or self.sha256


class ContentItem(Base):
    __tablename__ = "content_items"
    id: Mapped[int] = mapped_column(primary_key=True)
    video_id: Mapped[int] = mapped_column(ForeignKey("videos.id"), unique=True)
    status: Mapped[Status] = mapped_column(String(20), default=Status.NEW, index=True)
    mode: Mapped[Mode] = mapped_column(String(20), default=Mode.REEL_API)
    current_version_id: Mapped[int | None] = mapped_column(Integer)
    scheduled_at: Mapped[datetime | None] = mapped_column(UTCDateTime, index=True)
    generation_requested: Mapped[bool] = mapped_column(Boolean, default=False)
    generation_note: Mapped[str | None] = mapped_column(Text)
    error: Mapped[str | None] = mapped_column(Text)
    media_id: Mapped[str | None] = mapped_column(String(100))
    permalink: Mapped[str | None] = mapped_column(String(500))
    published_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, onupdate=utcnow)
    video: Mapped[Video] = relationship(back_populates="item")


class ContentVersion(Base):
    """Immutable. Every edit adds a row."""

    __tablename__ = "content_versions"
    __table_args__ = (UniqueConstraint("item_id", "number"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    item_id: Mapped[int] = mapped_column(ForeignKey("content_items.id"), index=True)
    number: Mapped[int] = mapped_column(Integer)
    hook: Mapped[str] = mapped_column(Text, default="")
    alt_hook: Mapped[str] = mapped_column(Text, default="")
    caption: Mapped[str] = mapped_column(Text, default="")
    cta: Mapped[str] = mapped_column(Text, default="")
    hashtags: Mapped[list] = mapped_column(JSON, default=list)
    technical_terms: Mapped[list] = mapped_column(JSON, default=list)
    cover_headline: Mapped[str] = mapped_column(Text, default="")
    pinned_comment: Mapped[str] = mapped_column(Text, default="")
    thumb_offset_ms: Mapped[int] = mapped_column(Integer, default=0)
    author: Mapped[str] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


class Approval(Base):
    __tablename__ = "approvals"
    id: Mapped[int] = mapped_column(primary_key=True)
    item_id: Mapped[int] = mapped_column(ForeignKey("content_items.id"), index=True)
    version_id: Mapped[int] = mapped_column(ForeignKey("content_versions.id"))
    fingerprint: Mapped[str] = mapped_column(String(64))
    via: Mapped[str] = mapped_column(String(20))
    approved_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    revoked_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    revoke_reason: Mapped[str | None] = mapped_column(Text)
    consumed_at: Mapped[datetime | None] = mapped_column(UTCDateTime)


class PublishAttempt(Base):
    __tablename__ = "publish_attempts"
    id: Mapped[int] = mapped_column(primary_key=True)
    item_id: Mapped[int] = mapped_column(ForeignKey("content_items.id"), index=True)
    approval_id: Mapped[int] = mapped_column(ForeignKey("approvals.id"))
    fingerprint: Mapped[str] = mapped_column(String(64))
    video_sha256: Mapped[str] = mapped_column(String(64), index=True)
    account_id: Mapped[str] = mapped_column(String(100))
    stage: Mapped[Stage] = mapped_column(String(30), default=Stage.STARTED)
    container_id: Mapped[str | None] = mapped_column(String(100))
    media_id: Mapped[str | None] = mapped_column(String(100))
    polls: Mapped[int] = mapped_column(Integer, default=0)
    retries: Mapped[int] = mapped_column(Integer, default=0)
    next_step_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    error: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, onupdate=utcnow)


class Event(Base):
    """Audit trail."""

    __tablename__ = "events"
    id: Mapped[int] = mapped_column(primary_key=True)
    at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, index=True)
    item_id: Mapped[int | None] = mapped_column(Integer, index=True)
    kind: Mapped[str] = mapped_column(String(50), index=True)
    actor: Mapped[str] = mapped_column(String(20))
    detail: Mapped[str] = mapped_column(Text, default="")


class Idea(Base):
    __tablename__ = "ideas"
    id: Mapped[int] = mapped_column(primary_key=True)
    topic: Mapped[str] = mapped_column(String(100))
    title: Mapped[str] = mapped_column(Text)
    hook: Mapped[str] = mapped_column(Text, default="")
    notes: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


class KV(Base):
    """Small non-secret state: connected account, folder IDs, last sync."""

    __tablename__ = "kv"
    key: Mapped[str] = mapped_column(String(100), primary_key=True)
    value: Mapped[dict | None] = mapped_column(JSON)


_engine = None
_Session = None


def init_db(url: str | None = None):
    """Create the engine and any missing tables. Safe to call repeatedly."""
    global _engine, _Session
    if _engine is not None and url is None:
        return _engine
    if _engine is not None:
        _engine.dispose()
    url = url or f"sqlite:///{get_settings().db_path}"
    _engine = create_engine(url)
    if url.startswith("sqlite"):

        @event.listens_for(_engine, "connect")
        def _pragmas(conn, _):
            conn.isolation_level = None  # we issue BEGIN ourselves, below
            cur = conn.cursor()
            cur.execute("PRAGMA busy_timeout=30000")  # backend + MCP server share the file
            cur.execute("PRAGMA journal_mode=WAL")
            cur.execute("PRAGMA foreign_keys=ON")
            cur.close()

        @event.listens_for(_engine, "begin")
        def _begin(conn):
            # Take the write lock up front, so "check status, then change it" cannot
            # interleave with the other process. Keep sessions short and never nest them.
            conn.exec_driver_sql("BEGIN IMMEDIATE")

    Base.metadata.create_all(_engine)
    _Session = sessionmaker(_engine, expire_on_commit=False)
    return _engine


def close_db() -> None:
    global _engine, _Session
    if _engine is not None:
        _engine.dispose()
    _engine = _Session = None


@contextmanager
def session():
    init_db()
    s = _Session()
    try:
        yield s
        s.commit()
    except BaseException:
        s.rollback()
        raise
    finally:
        s.close()


def log_event(s, kind: str, actor: str, detail: str = "", item_id: int | None = None) -> None:
    s.add(Event(kind=kind, actor=actor, detail=detail[:2000], item_id=item_id))


def kv_get(s, key: str, default=None):
    row = s.get(KV, key)
    return row.value if row and row.value is not None else default


def kv_set(s, key: str, value) -> None:
    s.merge(KV(key=key, value=value))


@contextmanager
def lock(name: str):
    """Cross-process lock. Yields False if another process holds it.
    The operating system releases it even if the holder crashes."""
    f = open(get_settings().data_dir / f".{name}.lock", "a+")
    try:
        try:
            if sys.platform == "win32":
                import msvcrt

                f.seek(0)
                msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl

                fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
            got = True
        except OSError:
            got = False
        yield got
        if got and sys.platform == "win32":
            f.seek(0)
            msvcrt.locking(f.fileno(), msvcrt.LK_UNLCK, 1)
    finally:
        f.close()
