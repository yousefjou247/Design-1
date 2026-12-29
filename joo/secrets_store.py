"""Tokens live in the OS keychain (Windows Credential Manager / macOS Keychain).

If no keychain is available, or a value is too large for it, they go to a file
readable only by your user inside data/secrets (which git ignores)."""
from __future__ import annotations

import logging
import os

import keyring
import keyring.errors

from .config import get_settings

SERVICE = "joo-social-ai"
log = logging.getLogger(__name__)


def _file(key: str):
    return get_settings().secrets_dir / f"{key}.secret"


def put(key: str, value: str) -> None:
    try:
        keyring.set_password(SERVICE, key, value)
        _file(key).unlink(missing_ok=True)
        return
    except Exception as e:  # backends raise many platform-specific types
        log.info("Keychain not usable for %s (%s); using a private file", key, type(e).__name__)
    try:
        keyring.delete_password(SERVICE, key)  # do not leave an older value behind
    except Exception:
        pass
    path = _file(key)
    tmp = path.with_suffix(".tmp")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(value)
    os.replace(tmp, path)


def get(key: str) -> str | None:
    if _file(key).exists():
        return _file(key).read_text(encoding="utf-8")
    try:
        return keyring.get_password(SERVICE, key)
    except Exception:
        return None


def delete(key: str) -> None:
    _file(key).unlink(missing_ok=True)
    try:
        keyring.delete_password(SERVICE, key)
    except Exception:
        pass
