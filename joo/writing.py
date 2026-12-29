"""Everything about the words: draft schema, final caption, limits, style checks, and
the briefs handed to whoever writes (Claude Desktop today; any other provider only has
to read a brief and call content.save_draft / content.save_analysis)."""
from __future__ import annotations

import re
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field, field_validator

from .errors import JooError

# https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media
MAX_CAPTION, MAX_HASHTAGS, MAX_MENTIONS = 2200, 30, 20

TOPICS = ["HYROX", "Exercise physiology", "Biomechanics", "Strength training", "Running",
          "Sports nutrition", "Supplements", "Fitness education", "Coaching"]


def style_guide() -> str:
    return (Path(__file__).parent / "prompts" / "style_guide.md").read_text(encoding="utf-8")


class DraftPatch(BaseModel):
    """Fields that may be edited. All optional."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    hook: str | None = Field(None, max_length=300)
    alt_hook: str | None = Field(None, max_length=300)
    caption: str | None = Field(None, max_length=5000)
    cta: str | None = Field(None, max_length=500)
    hashtags: list[str] | None = Field(None, max_length=100)
    technical_terms: list[str] | None = Field(None, max_length=50)
    cover_headline: str | None = Field(None, max_length=120)
    pinned_comment: str | None = Field(None, max_length=1000)
    thumb_offset_ms: int | None = Field(None, ge=0, le=900_000)

    @field_validator("hashtags")
    @classmethod
    def _tags(cls, tags):
        if tags is None:
            return None
        out: list[str] = []
        for t in tags:
            t = re.sub(r"[^\w]", "", t)
            if t and f"#{t}".lower() not in [o.lower() for o in out]:
                out.append(f"#{t}")
        return out


class Draft(DraftPatch):
    """A complete Reel draft, as written by Claude."""

    hook: str = Field(min_length=1, max_length=300)
    alt_hook: str = Field(min_length=1, max_length=300)
    caption: str = Field(min_length=1, max_length=5000)
    cta: str = Field(min_length=1, max_length=500)
    hashtags: list[str] = Field(min_length=1, max_length=100)
    technical_terms: list[str] = Field(max_length=50)
    cover_headline: str = Field(min_length=1, max_length=120)
    pinned_comment: str = Field(min_length=1, max_length=1000)


class Analysis(BaseModel):
    """What Claude saw in the keyframes."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    main_topic: str = Field(min_length=1, max_length=300)
    exercise: str = Field(max_length=300)
    educational_message: str = Field(max_length=1000)
    target_audience: str = Field(max_length=300)
    hook_opportunity: str = Field(max_length=500)
    visual_moments: list[str] = Field(max_length=20)
    suggested_title: str = Field(max_length=200)
    suggested_cover_text: str = Field(max_length=120)
    suggested_cta: str = Field(max_length=500)
    uncertainties: str = Field(
        max_length=1000, description="What the frames cannot confirm (speech, reps between frames, load...)")


def final_caption(v) -> str:
    """The exact text sent to Instagram."""
    return "\n\n".join(p for p in (v.caption, v.cta, " ".join(v.hashtags or [])) if p)


def check_limits(text: str) -> None:
    if len(text) > MAX_CAPTION:
        raise JooError(f"Caption, CTA and hashtags total {len(text)} characters. Instagram's limit is {MAX_CAPTION}.")
    if (n := len(re.findall(r"#\w+", text))) > MAX_HASHTAGS:
        raise JooError(f"{n} hashtags. Instagram's limit is {MAX_HASHTAGS}.")
    if (n := len(re.findall(r"(?<!\w)@\w+", text))) > MAX_MENTIONS:
        raise JooError(f"{n} @mentions. Instagram's limit is {MAX_MENTIONS}.")


_UNSOURCED = r"(ال)?دراس(ات|ة)\s*(كلها\s*)?(أ|ا)ثبتت|(ال)?(أ|ا)بحاث\s*(أ|ا)ثبتت|العلم\s*(أ|ا)ثبت|(studies|research) (show|prove)"
_HYPE = r"مضمون|100\s*%|١٠٠\s*٪|سحري|معجزة|نتيجة فورية|guaranteed|miracle"
_MEDICAL = r"يعالج|بيعالج|علاج نهائي|يشفي|بيشفي|\bcures?\b"
_EMOJI = r"[\U0001F300-\U0001FAFF\u2600-\u27BF]"


def lint(d: dict) -> list[str]:
    """Advisory warnings for the reviewer. They cannot prove a claim is true."""
    text = "\n".join(str(d.get(k) or "") for k in ("hook", "alt_hook", "caption", "cta", "pinned_comment"))
    out = []
    arabic, latin = len(re.findall(r"[\u0600-\u06FF]", d.get("caption") or "")), len(re.findall(r"[A-Za-z]", d.get("caption") or ""))
    if arabic < latin:
        out.append("The caption is mostly not Arabic.")
    if re.search(_UNSOURCED, text, re.I):
        out.append("Mentions studies in general. Name a real source or soften the claim.")
    if re.search(_HYPE, text, re.I):
        out.append("Sounds like a guarantee or exaggeration.")
    if re.search(_MEDICAL, text, re.I):
        out.append("Possible medical claim. Check it carefully.")
    if len(re.findall(_EMOJI, text)) > 6:
        out.append("A lot of emojis.")
    if len(d.get("hashtags") or []) > 10:
        out.append("More than 10 hashtags. Keep only the ones about this video.")
    if any(len(p) > 400 for p in (d.get("caption") or "").split("\n")):
        out.append("A paragraph is too long to read comfortably on a phone.")
    return out
