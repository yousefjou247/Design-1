"""Settings, loaded from the project's .env file and the environment."""
from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from zoneinfo import ZoneInfo

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Absolute: Claude Desktop launches the MCP server from an arbitrary folder.
PROJECT_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="JOO_", env_file=PROJECT_ROOT / ".env", env_file_encoding="utf-8", extra="ignore"
    )

    port: int = Field(8000, ge=1024, le=65535)
    timezone: str = "Africa/Cairo"
    data_dir: Path = PROJECT_ROOT / "data"
    max_video_mb: int = Field(2048, ge=1)
    missed_grace_minutes: int = Field(15, ge=1, le=1440)

    drive_root_folder: str = "JOO Social AI"
    drive_poll_minutes: int = Field(10, ge=1)
    drive_move_files: bool = True

    meta_app_id: str = ""
    meta_app_secret: str = ""
    meta_config_id: str = ""
    graph_version: str = Field("v27.0", pattern=r"^v\d+\.\d+$")
    publishing_enabled: bool = False

    @field_validator("data_dir", mode="before")
    @classmethod
    def _data_dir(cls, v):
        if not v:
            return PROJECT_ROOT / "data"
        p = Path(v).expanduser()
        return p if p.is_absolute() else PROJECT_ROOT / p

    @field_validator("timezone")
    @classmethod
    def _tz(cls, v):
        ZoneInfo(v)  # raises if unknown
        return v

    @property
    def tz(self) -> ZoneInfo:
        return ZoneInfo(self.timezone)

    @property
    def db_path(self) -> Path:
        return self.data_dir / "joo.db"

    @property
    def media_dir(self) -> Path:
        return self.data_dir / "media"

    @property
    def secrets_dir(self) -> Path:
        return self.data_dir / "secrets"

    @property
    def backups_dir(self) -> Path:
        return self.data_dir / "backups"

    @property
    def logs_dir(self) -> Path:
        return self.data_dir / "logs"

    @property
    def google_client_file(self) -> Path:
        return self.secrets_dir / "google_client_secret.json"

    @property
    def base_url(self) -> str:
        return f"http://127.0.0.1:{self.port}"

    def ensure_dirs(self) -> None:
        for d in (self.data_dir, self.media_dir, self.secrets_dir, self.backups_dir, self.logs_dir):
            d.mkdir(parents=True, exist_ok=True)
        try:
            self.secrets_dir.chmod(0o700)
        except OSError:
            pass


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    s.ensure_dirs()
    return s
