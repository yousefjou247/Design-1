import hashlib
import json

import httplib2
import pytest
from googleapiclient.discovery import build
from googleapiclient.http import HttpMockSequence

from joo import content, db, drive, library
from joo.db import ContentItem, Status, Video


class FakeDrive:
    """In-memory Google Drive (test-only)."""

    def __init__(self):
        self.folders, self.files, self.downloads = {}, {}, 0

    def find_folder(self, name, parent):
        return self.folders.get((name, parent))

    def create_folder(self, name, parent):
        self.folders[(name, parent)] = f"id-{name}"
        return f"id-{name}"

    def add(self, fid, name, data, folder="01_INBOX", mime="video/mp4"):
        self.files[fid] = dict(id=fid, name=name, mimeType=mime, size=str(len(data)),
                               md5Checksum=hashlib.md5(data).hexdigest(), data=data, folder=f"id-{folder}")

    def list_files(self, folder_id):
        return [f for f in self.files.values() if f["folder"] == folder_id]

    def download(self, fid, dest):
        self.downloads += 1
        dest.write_bytes(self.files[fid]["data"])

    def move(self, fid, new, old):
        assert self.files[fid]["folder"] == old
        self.files[fid]["folder"] = new

    def where(self, fid):
        return self.files[fid]["folder"].removeprefix("id-")


@pytest.fixture
def gd(sample):
    f = FakeDrive()
    f.add("A", "squat.mp4", sample.read_bytes())
    return f


def test_downloads_new_video_and_files_it(gd):
    r = drive.sync(gd)
    assert r["new"] == 1 and gd.where("A") == "02_PROCESSING"
    library.process_pending()
    drive.sync(gd)
    assert gd.where("A") == "03_PENDING_APPROVAL" and gd.downloads == 1


def test_same_content_new_id_not_downloaded_again(gd, sample):
    drive.sync(gd)
    gd.add("B", "copy.mp4", sample.read_bytes())
    r = drive.sync(gd)
    assert gd.downloads == 1 and r["duplicates"] == 1
    with db.session() as s:
        assert s.query(ContentItem).count() == 1
    assert drive.sync(gd)["duplicates"] == 0
    assert "B" in gd.files  # never deleted


def test_moving_to_approved_folder_is_not_approval(gd):
    drive.sync(gd)
    library.process_pending()
    gd.files["A"]["folder"] = "id-04_APPROVED"
    drive.sync(gd)
    with db.session() as s:
        assert s.query(ContentItem).one().status == Status.DRAFT
    assert gd.where("A") == "03_PENDING_APPROVAL"


def test_non_videos_ignored_and_corrupt_download_rejected(gd, monkeypatch):
    gd.add("T", "notes.txt", b"hi", mime="text/plain")
    monkeypatch.setattr(gd, "download", lambda fid, dest: dest.write_bytes(b"partial"))
    r = drive.sync(gd)
    assert r["new"] == 0 and "squat.mp4" in r["errors"][0]
    with db.session() as s:
        assert s.query(Video).count() == 0
    assert not list(library.get_settings().media_dir.glob("*.part"))


def test_one_bad_file_does_not_block_others(gd, sample):
    gd.add("0", "bad.mp4", b"z" * 10)
    gd.files["0"]["md5Checksum"] = "wrong"
    r = drive.sync(gd)
    assert r["new"] == 1 and len(r["errors"]) == 1


def test_read_only_mode_never_moves(gd, settings, monkeypatch):
    monkeypatch.setattr(settings, "drive_move_files", False)
    for n in ("JOO Social AI",):
        gd.create_folder(n, None)
    gd.create_folder("01_INBOX", "id-JOO Social AI")
    monkeypatch.setattr(gd, "move", None)
    monkeypatch.setattr(gd, "create_folder", None)
    assert drive.sync(gd)["new"] == 1
    assert drive.sync(gd)["new"] == 0


def test_file_removed_from_drive_keeps_local_copy(gd):
    drive.sync(gd)
    del gd.files["A"]
    drive.sync(gd)
    with db.session() as s:
        assert s.query(ContentItem).count() == 1


def test_real_client_follows_pages():
    http = HttpMockSequence([
        ({"status": "200"}, json.dumps({"files": [{"id": "1"}], "nextPageToken": "n"})),
        ({"status": "200"}, json.dumps({"files": [{"id": "2"}]}))])
    c = drive.DriveClient(build("drive", "v3", http=http, static_discovery=True))
    assert [f["id"] for f in c.list_files("X")] == ["1", "2"]


def test_real_client_download_and_query_escaping(tmp_path):
    http = HttpMockSequence([({"status": "200", "content-range": "bytes 0-4/5"}, b"hello"),
                             ({"status": "200"}, json.dumps({"files": []}))])
    c = drive.DriveClient(build("drive", "v3", http=http, static_discovery=True))
    c.download("1", tmp_path / "f")
    assert (tmp_path / "f").read_bytes() == b"hello"
    assert c.find_folder("Joo's", None) is None
    assert "Joo%5C%27s" in http.request_sequence[-1][0]


def test_not_connected():
    from joo.errors import NotConnected
    with pytest.raises(NotConnected):
        drive.sync()
