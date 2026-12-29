"""Claude Desktop configuration."""
from __future__ import annotations

import json
import os
import shutil
import sys
from datetime import datetime
from pathlib import Path

from .config import PROJECT_ROOT
from .errors import JooError

NAME = "joo-social-ai"


def entry() -> dict:
    return {"command": sys.executable, "args": [str(PROJECT_ROOT / "run_mcp.py")]}


def config_path() -> Path:
    if sys.platform == "darwin":
        return Path.home() / "Library/Application Support/Claude/claude_desktop_config.json"
    if sys.platform == "win32":
        # Store/MSIX installs keep a private copy of %APPDATA%.
        for p in Path(os.environ.get("LOCALAPPDATA", "")).glob("Packages/Claude_*/LocalCache/Roaming/Claude"):
            return p / "claude_desktop_config.json"
        return Path(os.environ["APPDATA"]) / "Claude" / "claude_desktop_config.json"
    return Path.home() / ".config/Claude/claude_desktop_config.json"


def install(path: Path | None = None) -> Path:
    """Add JOO to Claude Desktop, keeping everything already in the file."""
    path = path or config_path()
    if not path.parent.is_dir():
        raise JooError(f"Claude Desktop settings were not found at {path.parent}. Install and open Claude Desktop "
                       "once, then run this again.")
    config = {}
    if path.exists():
        try:
            config = json.loads(path.read_text(encoding="utf-8-sig") or "{}")
            if not isinstance(config, dict) or not isinstance(config.get("mcpServers", {}), dict):
                raise ValueError
        except ValueError:
            raise JooError(f"{path} is not valid JSON, so it was left untouched. Fix it first.") from None
        shutil.copy2(path, path.with_name(f"{path.name}.backup-{datetime.now():%Y%m%d-%H%M%S}"))
    config.setdefault("mcpServers", {})[NAME] = entry()
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(config, indent=2, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, path)
    return path
