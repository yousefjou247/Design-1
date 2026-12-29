"""FFmpeg / OpenCV: metadata, representative frames, Instagram spec checks."""
from __future__ import annotations

import json
import shutil
import struct
import subprocess
from pathlib import Path

import cv2

from .errors import JooError


def _run(cmd: list[str], timeout: int) -> str:
    if not shutil.which(cmd[0]):
        raise JooError(f"{cmd[0]} is not installed. See INSTALLATION_GUIDE.md.")
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout,
                           stdin=subprocess.DEVNULL)
    except subprocess.TimeoutExpired:
        raise JooError(f"{cmd[0]} took too long on this video.") from None
    if r.returncode:
        raise JooError(f"{cmd[0]} could not read this video: {r.stderr.strip()[-300:]}")
    return r.stdout


def _moov_first(path: Path) -> bool:
    """True when the MP4/MOV index comes before the media data."""
    size = path.stat().st_size
    with open(path, "rb") as f:
        pos = 0
        while pos + 8 <= size:
            f.seek(pos)
            n, kind = struct.unpack(">I4s", f.read(8))
            if kind == b"moov":
                return True
            if kind == b"mdat":
                return False
            if n == 1:
                n = struct.unpack(">Q", f.read(8))[0]
            if n < 8:
                return False
            pos += n
    return False


def _aspect(w: int, h: int) -> str:
    for a, b in ((9, 16), (16, 9), (4, 5), (1, 1), (3, 4), (4, 3)):
        if abs(w / h - a / b) < 0.01:
            return f"{a}:{b}"
    return f"{w / h:.2f}:1"


def probe(path: Path) -> dict:
    path = Path(path)
    info = json.loads(_run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams",
                            str(path)], 60))
    streams = info.get("streams", [])
    v = next((x for x in streams if x["codec_type"] == "video" and not x.get("disposition", {}).get("attached_pic")), None)
    if not v:
        raise JooError("This file has no video in it.")
    a = next((x for x in streams if x["codec_type"] == "audio"), None)
    w, h = int(v["width"]), int(v["height"])
    rotation = next((int(d["rotation"]) for d in v.get("side_data_list", []) if "rotation" in d), 0)
    if abs(rotation) % 180 == 90:
        w, h = h, w
    num, den = (v.get("avg_frame_rate") or "0/1").split("/")
    fps = float(num) / float(den) if float(den) else 0.0
    fmt = info["format"]
    duration = float(fmt.get("duration") or v.get("duration") or 0)
    if duration <= 0:
        raise JooError("This video has no readable duration.")
    size = path.stat().st_size
    return {
        "duration": round(duration, 2), "width": w, "height": h, "fps": round(fps, 3), "aspect_ratio": _aspect(w, h),
        "size": size, "bitrate": int(fmt.get("bit_rate") or size * 8 / duration), "container": fmt["format_name"],
        "video_codec": v["codec_name"], "pixel_format": v.get("pix_fmt"), "field_order": v.get("field_order"),
        "has_audio": a is not None, "audio_codec": a and a["codec_name"],
        "audio_rate": a and int(a.get("sample_rate") or 0), "audio_channels": a and int(a.get("channels") or 0),
        "moov_first": _moov_first(path),
    }


def instagram_problems(m: dict) -> list[str]:
    """Differences from Meta's published Reel specs (IG User Media reference)."""
    p = []
    if "mp4" not in m["container"]:
        p.append("container must be MP4 or MOV")
    if m["video_codec"] not in ("h264", "hevc"):
        p.append(f"video codec {m['video_codec']} (needs H.264 or HEVC)")
    if not (m["pixel_format"] or "").startswith(("yuv420p", "yuvj420p")):
        p.append(f"pixel format {m['pixel_format']} (needs 4:2:0)")
    if m["field_order"] not in (None, "progressive", "unknown"):
        p.append("interlaced video")
    if not 23 <= m["fps"] <= 60.01:
        p.append(f"frame rate {m['fps']:g} (needs 23-60)")
    if m["width"] > 1920:
        p.append(f"width {m['width']} px (max 1920)")
    if m["bitrate"] > 25_000_000:
        p.append("bitrate above 25 Mbps")
    if m["duration"] < 3:
        p.append("shorter than 3 seconds")
    if m["duration"] > 900:
        p.append("longer than 15 minutes")
    if m["size"] > 300_000_000:
        p.append("larger than 300 MB")
    if m["has_audio"] and (m["audio_codec"] != "aac" or m["audio_rate"] > 48000 or m["audio_channels"] > 2):
        p.append("audio must be AAC, up to 48 kHz, mono or stereo")
    if not m["moov_first"]:
        p.append("moov atom is not at the front of the file")
    return p


def convert_for_instagram(src: Path, dst: Path) -> None:
    m = probe(src)
    problems = instagram_problems(m)
    if m["duration"] < 3 or m["duration"] > 900:
        raise JooError("Reels must be between 3 seconds and 15 minutes. Trim the video first.")
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-map", "0:v:0", "-map", "0:a:0?"]
    if all("moov" in p for p in problems):
        cmd += ["-c", "copy"]  # only the index is misplaced: no quality loss
    else:
        limit = 1080 if m["height"] > m["width"] else 1920
        rate = int(min(12_000_000, 270_000_000 * 8 / m["duration"] - 128_000))
        cmd += ["-vf", f"scale='min({limit},iw)':-2,format=yuv420p", "-c:v", "libx264", "-preset", "medium",
                "-crf", "18", "-maxrate", str(rate), "-bufsize", str(rate), "-bf", "0", "-flags", "+cgop",
                "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2", "-use_editlist", "0"]
        if not 23 <= m["fps"] <= 60:
            cmd += ["-r", "30"]
    tmp = dst.with_name("converting.mp4")
    try:
        _run([*cmd, "-movflags", "+faststart", str(tmp)], 7200)
        left = instagram_problems(probe(tmp))
        if left:
            raise JooError("The converted copy still has problems: " + "; ".join(left))
        tmp.replace(dst)
    finally:
        tmp.unlink(missing_ok=True)


def extract_keyframes(path: Path, out_dir: Path, count: int = 8, max_side: int = 1024) -> list[dict]:
    """One frame per equal slice of the video: the opening frame, then the sharpest
    frame that also differs from the one before it."""
    cap = cv2.VideoCapture(str(path))
    try:
        fps = cap.get(cv2.CAP_PROP_FPS) or 30
        total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        if not cap.isOpened() or total <= 0:
            raise JooError("OpenCV could not read frames from this video.")
        count = min(count, total)
        out_dir.mkdir(parents=True, exist_ok=True)
        result, prev, pos = [], None, 0
        for seg in range(count):
            lo, hi = total * seg // count, total * (seg + 1) // count
            picks = [0] if seg == 0 else sorted({lo + (hi - lo) * k // 5 for k in range(5)})
            best = None
            for n in picks:
                # Seeking re-decodes from the previous keyframe, so walk forward over short gaps.
                if not 0 <= n - pos <= 300:
                    cap.set(cv2.CAP_PROP_POS_FRAMES, n)
                    pos = n
                while pos < n and cap.grab():
                    pos += 1
                ok, img = cap.read()
                if not ok:
                    continue
                pos += 1
                small = cv2.resize(img, (160, 160))
                sharp = cv2.Laplacian(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY), cv2.CV_64F).var()
                hist = cv2.calcHist([small], [0, 1, 2], None, [8, 8, 8], [0, 256] * 3)
                hist = cv2.normalize(hist, None).flatten()
                change = 1.0 if prev is None else cv2.compareHist(prev, hist, cv2.HISTCMP_BHATTACHARYYA)
                score = sharp * (0.3 + change)
                if best is None or score > best[0]:
                    best = (score, n, img, hist)
            if best is None:
                continue
            _, n, img, prev = best
            scale = max_side / max(img.shape[:2])
            if scale < 1:
                img = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
            ok, jpg = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 85])
            name = f"frame_{len(result):02d}.jpg"
            (out_dir / name).write_bytes(jpg.tobytes())  # imwrite breaks on non-ASCII Windows paths
            result.append({"file": name, "t": round(n / fps, 2)})
        if not result:
            raise JooError("No frames could be decoded from this video.")
        return result
    finally:
        cap.release()
