"""Web API used by the PWA, the share target and the browser extension.

POST /api/check            multipart: text?, url?, file?   header X-Client-Id (random, anonymous)
GET  /api/check/{id}       job status, progress messages and the result
GET  /api/check/{id}/card.png   shareable correction card
POST /api/check/{id}/feedback   {"rating": "up"|"down", "note"?: str}; "down" goes to review
POST /api/translate        {"language", "texts": [...]}: an answer or card, in another language
POST /api/for-you          {"recent": [...], "language"}: myth busters picked for this person
POST /api/ai-check         multipart: file. "Was this made or changed with AI?" (answers directly)
Job ids are random 128-bit values, so a result URL is only known to whoever created it.
"""

import asyncio
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, Response, UploadFile
from pydantic import BaseModel, Field

from app.ai_detect.signals import MediaKind
from app.ai_detect.standalone import AICheckResult
from app.api.telegram import get_queue, get_reviews
from app.core.config import Settings, get_settings
from app.core.jobs import MAX_UPLOAD_BYTES, JobRecord, JobStore, RedisJobStore
from app.core.llm import StructuredLLM
from app.core.models import Part, PartKind, Platform, ReplyTarget, Submission
from app.core.ratelimit import RateLimiter, RedisRateLimiter
from app.core.review import ReviewStore, clean_note, item_from_public
from app.ingestion.base import JobQueue
from app.ingestion.common import hash_user
from app.ingestion.handler import CHECK_JOB
from app.recommend import FeedCache, ForYou
from app.respond.share_card import render_card

router = APIRouter(prefix="/api", tags=["web"])

MEDIA_KINDS = {"image": PartKind.IMAGE, "audio": PartKind.AUDIO, "video": PartKind.VIDEO}
MAX_TEXT = 10_000
HEIC_SUFFIXES = (".heic", ".heif")
LANGUAGE_RE = r"^([a-z]{2,3}(-[A-Za-z0-9]{2,8})?)?$"  # "", "es", "pt-BR", "zh-Hans"
TRANSLATE_PER_HOUR = 60


@lru_cache
def _jobs(redis_url: str) -> RedisJobStore:
    return RedisJobStore(redis_url)


@lru_cache
def _limiter(redis_url: str) -> RedisRateLimiter:
    return RedisRateLimiter(redis_url)


def get_jobs(settings: Annotated[Settings, Depends(get_settings)]) -> JobStore:
    return _jobs(settings.redis_url)


def get_limiter(settings: Annotated[Settings, Depends(get_settings)]) -> RateLimiter:
    return _limiter(settings.redis_url)


FEEDBACK_PER_HOUR = 30


def _language_hint(accept_language: str | None) -> str | None:
    if not accept_language:
        return None
    first = accept_language.split(",")[0].split(";")[0].strip()
    return first or None


@router.post("/check", status_code=202)
async def create_check(
    settings: Annotated[Settings, Depends(get_settings)],
    jobs: Annotated[JobStore, Depends(get_jobs)],
    queue: Annotated[JobQueue, Depends(get_queue)],
    limiter: Annotated[RateLimiter, Depends(get_limiter)],
    client_id: Annotated[str, Header(alias="X-Client-Id", min_length=8, max_length=64)],
    text: Annotated[str, Form(max_length=MAX_TEXT)] = "",
    url: Annotated[str, Form(max_length=2000)] = "",
    file: Annotated[UploadFile | None, File()] = None,
    accept_language: Annotated[str | None, Header()] = None,
    reply_language: Annotated[str, Form(pattern=LANGUAGE_RE)] = "",
) -> dict[str, str]:
    salt = settings.user_hash_salt.get_secret_value()
    user_hash = hash_user(salt, "web", client_id)
    if not await limiter.allow(user_hash, settings.web_checks_per_hour):
        raise HTTPException(429, "Too many checks. Please try again later.")

    parts: list[Part] = []
    combined = "\n".join(x for x in (text.strip(), url.strip()) if x)
    if combined:
        parts.append(Part(kind=PartKind.TEXT, text=combined))
    if file is not None and file.filename:
        kind = MEDIA_KINDS.get((file.content_type or "").split("/")[0])
        # Chrome and Windows often send HEIC with no type or application/octet-stream.
        if kind is None and file.filename.lower().endswith(HEIC_SUFFIXES):
            kind = PartKind.IMAGE
        if kind is None:
            raise HTTPException(415, "Send an image, audio or video file.")
        data = await file.read(MAX_UPLOAD_BYTES + 1)
        if len(data) > MAX_UPLOAD_BYTES:
            raise HTTPException(413, "File too large (max 20 MB).")
        key = await jobs.put_upload(data, Path(file.filename).name)
        parts.append(Part(kind=kind, media_ref=key))
    if not parts:
        raise HTTPException(422, "Send some text, a link, or a file to check.")

    job = await jobs.create()
    submission = Submission(
        platform=Platform.WEB,
        user_hash=user_hash,
        language_hint=_language_hint(accept_language),
        parts=parts,
    )
    target = ReplyTarget(platform=Platform.WEB, chat_id=job.id)
    await queue.enqueue(
        CHECK_JOB,
        {
            "submission": submission.model_dump(mode="json"),
            "target": target.model_dump(mode="json"),
            "reply_language": reply_language or None,
        },
    )
    return {"id": job.id}


@router.get("/check/{job_id}", response_model=JobRecord)
async def get_check(job_id: str, jobs: Annotated[JobStore, Depends(get_jobs)]) -> JobRecord:
    rec = await jobs.get(job_id) if job_id.isalnum() else None
    if rec is None:
        raise HTTPException(404, "Not found or expired")
    return rec


@router.get("/check/{job_id}/card.png")
async def share_card(
    job_id: str,
    jobs: Annotated[JobStore, Depends(get_jobs)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> Response:
    rec = await jobs.get(job_id) if job_id.isalnum() else None
    if rec is None or rec.result is None:
        raise HTTPException(404, "Not found or not ready")
    r = rec.result
    top = r.sources[0] if r.sources else None
    png = await asyncio.to_thread(
        render_card,
        verdict=r.verdict,
        verdict_label=r.verdict_label,
        claim=r.headline_claim(),
        explanation=r.explanation,
        source=(top.publisher or top.url) if top else None,
        font_dir=Path(settings.share_card_font_dir),
    )
    return Response(png, media_type="image/png", headers={"Cache-Control": "private, max-age=3600"})


class Feedback(BaseModel):
    rating: Literal["up", "down"]
    note: str = Field(default="", max_length=2000)


@router.post("/check/{job_id}/feedback")
async def feedback(
    job_id: str,
    body: Feedback,
    settings: Annotated[Settings, Depends(get_settings)],
    jobs: Annotated[JobStore, Depends(get_jobs)],
    reviews: Annotated[ReviewStore, Depends(get_reviews)],
    limiter: Annotated[RateLimiter, Depends(get_limiter)],
    client_id: Annotated[str, Header(alias="X-Client-Id", min_length=8, max_length=64)],
) -> dict[str, str | None]:
    """Thumbs up/down on a web answer. Thumbs down (with an optional note) is queued for a
    person to review; nothing about the user is stored."""
    user_hash = hash_user(settings.user_hash_salt.get_secret_value(), "web", client_id)
    if not await limiter.allow(user_hash + ":feedback", FEEDBACK_PER_HOUR):
        raise HTTPException(429, "Too much feedback. Please try again later.")
    rec = await jobs.get(job_id) if job_id.isalnum() else None
    if rec is None or rec.result is None:
        raise HTTPException(404, "Not found or not ready")
    await reviews.count_feedback(body.rating)
    if body.rating == "up":
        return {"status": "thanks", "review_id": None}
    r = rec.result
    item = item_from_public(
        platform="web",
        language=r.language,
        claims=r.claims,
        verdict=r.verdict,
        confidence=r.confidence,
        sources=[s.url for s in r.sources],
    )
    item.note = clean_note(body.note)
    await reviews.add(item)
    return {"status": "queued_for_review", "review_id": item.id}


# ---- For you ----------------------------------------------------------------------------------

FOR_YOU_PER_HOUR = 30
FOR_YOU_TTL_S = 1800


class ForYouRequest(BaseModel):
    recent: list[str] = Field(default_factory=list, max_length=10)
    language: str | None = Field(default=None, max_length=20)


@lru_cache
def _feeds() -> FeedCache:
    import httpx

    return FeedCache(
        httpx.AsyncClient(headers={"User-Agent": "Mozilla/5.0 (compatible; fact-check-client/1.0)"})
    )


def get_feeds() -> FeedCache:
    return _feeds()


_for_you_cache: dict[tuple[tuple[str, ...], str], tuple[float, ForYou]] = {}


def _engine(settings: Settings, http: object) -> StructuredLLM | None:
    from app.core.container import build_deps

    try:
        return build_deps(settings, http).llm  # type: ignore[arg-type]
    except Exception:
        return None  # no AI key: word-overlap ranking still works


@router.post("/for-you")
async def for_you(
    body: ForYouRequest,
    settings: Annotated[Settings, Depends(get_settings)],
    limiter: Annotated[RateLimiter, Depends(get_limiter)],
    feeds: Annotated[FeedCache, Depends(get_feeds)],
    client_id: Annotated[str, Header(alias="X-Client-Id", min_length=8, max_length=64)],
) -> ForYou:
    """Recent fact-checks from real fact-checkers that match what this person checked."""
    import time

    from app.recommend import recommend

    recent = tuple(r.strip()[:300] for r in body.recent if r.strip())
    key = (recent, (body.language or "en").lower())
    cached = _for_you_cache.get(key)
    if cached and time.time() - cached[0] < FOR_YOU_TTL_S:
        return cached[1]
    user_hash = hash_user(settings.user_hash_salt.get_secret_value(), "web", client_id)
    use_ai = await limiter.allow(f"foryou:{user_hash}", FOR_YOU_PER_HOUR)
    items = await feeds.items()
    llm = _engine(settings, feeds.http) if use_ai else None
    result = await recommend(items, list(recent), body.language, llm)
    if len(_for_you_cache) > 500:
        _for_you_cache.clear()
    _for_you_cache[key] = (time.time(), result)
    return result


class TranslateRequest(BaseModel):
    language: str = Field(pattern=LANGUAGE_RE, min_length=2)
    texts: list[Annotated[str, Field(max_length=3000)]] = Field(max_length=40)


class _Translated(BaseModel):
    texts: list[str]


@router.post("/translate")
async def translate(
    body: TranslateRequest,
    settings: Annotated[Settings, Depends(get_settings)],
    limiter: Annotated[RateLimiter, Depends(get_limiter)],
    feeds: Annotated[FeedCache, Depends(get_feeds)],
    client_id: Annotated[str, Header(alias="X-Client-Id", min_length=8, max_length=64)],
) -> _Translated:
    """An answer (or For you cards) in another language. Same order and count as sent."""
    from app.core import prompts

    if not body.texts:
        return _Translated(texts=[])
    user_hash = hash_user(settings.user_hash_salt.get_secret_value(), "web", client_id)
    if not await limiter.allow(f"translate:{user_hash}", TRANSLATE_PER_HOUR):
        raise HTTPException(429, "Too many translations. Please try again later.")
    llm = _engine(settings, feeds.http)
    if llm is None:
        raise HTTPException(503, "Translation needs the AI key.")
    numbered = "\n".join(f"<t{n}>{t}</t{n}>" for n, t in enumerate(body.texts))
    try:
        async with asyncio.timeout(40):
            out = await llm.structured(
                stage="translate",
                system=prompts.render("translate_many.v1"),
                user=f"Target language: {body.language}\n\n{numbered}",
                output=_Translated,
                effort="low",
                max_tokens=6000,
            )
    except Exception as exc:
        raise HTTPException(502, "Translation failed. Please try again.") from exc
    if len(out.texts) != len(body.texts):
        raise HTTPException(502, "Translation failed. Please try again.")
    return out


# ---- AI detector --------------------------------------------------------------------------------

AI_CHECK_KINDS: dict[str, MediaKind] = {"image": "image", "video": "video", "audio": "audio"}


@router.post("/ai-check")
async def ai_check(
    settings: Annotated[Settings, Depends(get_settings)],
    limiter: Annotated[RateLimiter, Depends(get_limiter)],
    feeds: Annotated[FeedCache, Depends(get_feeds)],
    client_id: Annotated[str, Header(alias="X-Client-Id", min_length=8, max_length=64)],
    file: Annotated[UploadFile, File()],
) -> AICheckResult:
    """Run every AI-content check on one picture, video or voice note. Nothing is kept."""
    from uuid import uuid4

    from app.ai_detect.standalone import check_media
    from app.core.container import build_ai
    from app.modality.media import temp_workdir

    user_hash = hash_user(settings.user_hash_salt.get_secret_value(), "web", client_id)
    if not await limiter.allow(f"ai:{user_hash}", settings.web_checks_per_hour):
        raise HTTPException(429, "Too many checks. Please try again later.")
    name = Path(file.filename or "upload").name
    kind: MediaKind | None = AI_CHECK_KINDS.get((file.content_type or "").split("/")[0])
    if kind is None and name.lower().endswith(HEIC_SUFFIXES):
        kind = "image"
    if kind is None:
        raise HTTPException(415, "Send a photo, video or voice note.")
    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "File too large (max 20 MB).")
    http = feeds.http
    with temp_workdir() as work:  # the upload is deleted when this block ends
        path = work / f"{uuid4().hex}{Path(name).suffix.lower()[:8]}"
        await asyncio.to_thread(path.write_bytes, data)
        try:
            result: AICheckResult = await check_media(
                path,
                kind,
                work,
                build_ai(settings, http),
                _engine(settings, http),
            )
        except Exception as exc:
            raise HTTPException(422, "We could not open that file.") from exc
    return result
