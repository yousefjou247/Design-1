from __future__ import annotations

import logging
import re
import sys
from logging.handlers import RotatingFileHandler

from .config import get_settings

_SECRET = re.compile(r"((?:access_token|client_secret|refresh_token|fb_exchange_token|appsecret_proof|code)"
                     r"[\"']?\s*[=:]\s*[\"']?|(?:OAuth|Bearer)\s+)([^\s&\"',}]+)", re.I)


class Redact(logging.Formatter):
    """Wraps a formatter so tokens never reach the log, tracebacks included."""

    def __init__(self, inner: logging.Formatter):
        super().__init__()
        self.inner = inner

    def format(self, record):
        return _SECRET.sub(r"\1[hidden]", self.inner.format(record))


def setup(name: str) -> None:
    fmt = Redact(logging.Formatter("%(asctime)s %(levelname)s %(name)s: %(message)s"))
    file = RotatingFileHandler(get_settings().logs_dir / f"{name}.log", maxBytes=2_000_000, backupCount=3,
                               encoding="utf-8")
    err = logging.StreamHandler(sys.stderr)  # stdout belongs to the MCP protocol
    for h in (file, err):
        h.setFormatter(fmt)
    logging.basicConfig(level=logging.INFO, handlers=[file, err], force=True)
    for noisy in ("httpx", "httpcore", "googleapiclient", "apscheduler", "google_auth_oauthlib", "requests_oauthlib"):
        logging.getLogger(noisy).setLevel(logging.WARNING)
