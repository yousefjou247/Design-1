import asyncio
import json
import subprocess
import sys
from datetime import timedelta

import pytest

from joo import content, db, mcp_server
from joo.config import PROJECT_ROOT
from joo.db import ContentItem, Status
from mcp.client import Client
from tests.conftest import DRAFT

REQUIRED = """list_new_videos get_video_details analyze_video generate_reel_caption regenerate_caption edit_caption
generate_hashtags generate_content_ideas list_pending_approvals approve_content reject_content schedule_reel
cancel_schedule get_publishing_status get_content_history get_system_health""".split()


def call(name, **args):
    async def go():
        async with Client(mcp_server.server) as c:
            return await c.call_tool(name, args)
    return asyncio.run(go())


def text(r):
    return "\n".join(c.text for c in r.content if c.type == "text")


def tools():
    async def go():
        async with Client(mcp_server.server) as c:
            return (await c.list_tools()).tools
    return asyncio.run(go())


def test_all_required_tools_exist():
    assert set(REQUIRED) <= {t.name for t in tools()}


def test_no_tool_can_publish_or_reveal_the_code(item_id, connected):
    names = {t.name for t in tools()}
    assert not [n for n in names if "publish_" in n or n.startswith("publish")]
    code = content.approval_code(item_id)
    for r in (call("get_video_details", content_id=item_id), call("list_pending_approvals"),
              call("generate_reel_caption", content_id=item_id), call("get_publishing_status", content_id=item_id),
              call("analyze_video", content_id=item_id), call("get_system_health")):
        assert not r.is_error, text(r)
        assert code not in text(r)


def test_analysis_returns_real_frames(item_id):
    r = call("analyze_video", content_id=item_id)
    assert len([c for c in r.content if c.type == "image"]) == 8
    assert "save_analysis" in text(r)


def test_full_conversation(sample, connected):
    from joo import library
    vid = library.import_local(sample, "a.mp4")
    library.process_pending()
    assert "a.mp4" in text(call("list_new_videos"))
    with db.session() as s:
        iid = s.get(db.Video, vid).item.id
    assert "Egyptian" in text(call("generate_reel_caption", content_id=iid))
    assert not call("save_draft", content_id=iid, draft=DRAFT).is_error
    assert "a.mp4" in text(call("list_pending_approvals"))
    when = (db.utcnow() + timedelta(days=2)).strftime("%Y-%m-%dT18:00")
    r = call("schedule_reel", content_id=iid, when=when)
    assert r.is_error and "not approved" in text(r)
    r = call("approve_content", content_id=iid, approval_code="123")
    assert r.is_error and "dashboard" in text(r)
    assert not call("approve_content", content_id=iid, approval_code=content.approval_code(iid)).is_error
    r = call("schedule_reel", content_id=iid, when=when)
    assert not r.is_error, text(r)
    assert not call("edit_caption", content_id=iid, caption="تعديل").is_error
    with db.session() as s:
        assert s.get(ContentItem, iid).status == Status.PENDING_APPROVAL


@pytest.mark.parametrize("name,args", [
    ("get_video_details", {"content_id": 999}), ("save_draft", {"content_id": 1, "draft": {"hook": "x"}}),
    ("schedule_reel", {"content_id": 1, "when": "friday"}), ("get_content_history", {"month": "2026-13"})])
def test_bad_input_is_explained(item_id, name, args):
    r = call(name, **args)
    assert r.is_error and text(r)


def test_ideas_and_history(item_id):
    assert not call("save_content_ideas", ideas=[{"topic": "HYROX", "title": "Sled push"}]).is_error
    assert "Sled push" in text(call("generate_content_ideas", topic="HYROX", count=3))
    assert not call("get_content_history", month="2026-05").is_error


def test_stdio_process_from_another_folder(tmp_path, settings):
    """Exactly how Claude Desktop starts it: absolute paths, unrelated working directory."""
    from mcp import StdioServerParameters
    from mcp.client.stdio import stdio_client
    import os

    async def go():
        p = StdioServerParameters(command=sys.executable, args=[str(PROJECT_ROOT / "run_mcp.py")], cwd=str(tmp_path),
                                  env={**os.environ, "JOO_DATA_DIR": str(settings.data_dir)})
        async with Client(stdio_client(p)) as c:
            return await c.call_tool("get_system_health", {})
    r = asyncio.run(go())
    assert not r.is_error and "ffmpeg" in text(r)
