"""Builds real dependencies from settings. Tests build fakes instead (tests/fakes.py)."""

import importlib.util
import tempfile
from pathlib import Path
from typing import TYPE_CHECKING

import httpx

from app.core.config import Settings
from app.core.db import get_engine
from app.core.gemini import GeminiMainLLM, GeminiSTT
from app.core.llm import AnthropicLLM, LLMClient, StructuredLLM
from app.core.logging import get_logger
from app.core.models import Platform
from app.matching.factcheck_index import FactCheckIndex, PgFactCheckIndex
from app.modality.base import SpeechToText
from app.modality.hashes import PgImageHashStore
from app.modality.links import YtDlpDownloader
from app.modality.process import MediaFetcher, MediaProviders
from app.pipeline import Deps, PipelineConfig
from app.research.sources.base import Source
from app.research.sources.factcheck_api import GoogleFactCheckSource
from app.research.sources.known import KnownFactChecksSource
from app.research.sources.news import BraveNewsSource, GdeltNewsSource
from app.research.sources.pubmed import PubMedSource
from app.research.sources.semantic_scholar import SemanticScholarSource
from app.research.sources.web_search import BraveWebSearchSource
from app.research.sources.wikipedia import WikipediaSource
from app.verify.judges import MIN_VALID_JUDGES, PANEL, JudgeSpec, panel_for

if TYPE_CHECKING:
    from app.ai_detect.detector import AIDetector
    from app.core.jobs import JobStore
    from app.ingestion.base import Messenger
    from app.language.detect import LanguageDetector
    from app.matching.verdict_cache import VerdictCache
    from app.respond.translate import Translator
    from app.worker import Extras

log = get_logger(__name__)


class ConfigError(Exception):
    pass


def _secret(value: object) -> str | None:
    get = getattr(value, "get_secret_value", None)
    return get() if get else None


# Wikipedia and other public APIs block clients without a contact link, mostly from cloud hosts.
USER_AGENT = "TrueFalse/0.1 (+https://github.com/arushiSH5-cyber/truefalse; misinformation checker)"


def build_http_client(settings: Settings) -> httpx.AsyncClient:
    return httpx.AsyncClient(
        timeout=httpx.Timeout(settings.http_timeout_seconds),
        headers={"User-Agent": USER_AGENT},
        follow_redirects=True,
    )


def build_sources(settings: Settings, http: httpx.AsyncClient) -> list[Source]:
    sources: list[Source] = []
    # Vetted myths + fact-checkers' feeds: no key, always on, looked up first for every claim.
    sources.append(KnownFactChecksSource(http))
    if key := _secret(settings.google_factcheck_api_key):
        sources.append(GoogleFactCheckSource(http, key))
    # Without a key Semantic Scholar answers 429 after about one search, which only burns the
    # research time budget; PubMed's keyless limit is fine.
    if s2_key := _secret(settings.semantic_scholar_api_key):
        sources.append(SemanticScholarSource(http, s2_key))
    sources.append(PubMedSource(http, _secret(settings.ncbi_api_key)))
    if settings.search_provider == "brave" and (key := _secret(settings.search_api_key)):
        sources.append(BraveWebSearchSource(http, key))
        sources.append(BraveNewsSource(http, key))
    else:
        sources.append(WikipediaSource(http))  # some general search, even with no key
    if settings.gdelt_enabled:
        sources.append(GdeltNewsSource(http))
    log.info("sources_enabled", sources=[s.kind.value for s in sources])
    return sources


def _judge_llm(
    settings: Settings, main: AnthropicLLM, provider: str, model: str
) -> StructuredLLM | None:
    """One judge's client, or None (logged) if its key or SDK extra is missing."""
    if provider == "anthropic":
        return main if model == main.model else main.with_model(model)
    key_name, extra, module = {
        "openai": ("OPENAI_API_KEY", "openai", "openai"),
        "google": ("GEMINI_API_KEY", "gemini", "google.genai"),
    }[provider]
    key = _secret(getattr(settings, key_name.lower()))
    if not key:
        log.warning("judge_skipped", model=f"{provider}:{model}", reason=f"{key_name} not set")
        return None
    if not importlib.util.find_spec(module.split(".")[0]):
        log.warning("judge_skipped", model=f"{provider}:{model}", reason=f"needs --extra {extra}")
        return None
    from app.core.providers import GeminiLLM, OpenAILLM

    if provider == "openai":
        return OpenAILLM(
            key,
            model,
            max_retries=settings.http_max_retries,
            send_reasoning_effort=settings.openai_reasoning_effort,
        )
    return GeminiLLM(key, model)


def build_panel(settings: Settings, main: AnthropicLLM) -> tuple[JudgeSpec, ...]:
    from app.core.providers import parse_model_specs

    judges: list[tuple[str, StructuredLLM]] = []
    for provider, model in parse_model_specs(settings.judge_models):
        llm = _judge_llm(settings, main, provider, model)
        if llm is not None:
            judges.append((f"{provider}:{model}", llm))
    if len(judges) < MIN_VALID_JUDGES:
        log.warning("judge_panel_single_model", model=main.model)
        return tuple(
            JudgeSpec(s.name, s.prompt, s.effort, main, f"anthropic:{main.model}") for s in PANEL
        )
    log.info("judge_panel", judges=[label for label, _ in judges])
    return panel_for(judges)


def build_ai(settings: Settings, http: httpx.AsyncClient) -> "AIDetector | None":
    if not settings.ai_detect_enabled:
        return None
    from app.ai_detect.classifiers import (
        HFAudioClassifier,
        HFImageClassifier,
        HiveClassifier,
        ScoreClassifier,
        SightengineClassifier,
    )
    from app.ai_detect.credentials import ContentCredentialsCheck
    from app.ai_detect.detector import AIDetector
    from app.ai_detect.reverse_image import ReverseImageSearch

    frames: list[ScoreClassifier] = []
    secret = _secret(settings.sightengine_api_secret)
    if settings.sightengine_api_user and secret:
        frames.append(SightengineClassifier(http, settings.sightengine_api_user, secret))
    if key := _secret(settings.hive_api_key):
        frames.append(HiveClassifier(http, key))
    local_ml = importlib.util.find_spec("transformers") is not None
    if settings.ai_image_model and local_ml:
        frames.append(HFImageClassifier(settings.ai_image_model))
    voice = (
        HFAudioClassifier(settings.ai_voice_model) if settings.ai_voice_model and local_ml else None
    )
    vision_key = _secret(settings.google_vision_api_key)
    detector = AIDetector(
        credentials=ContentCredentialsCheck() if importlib.util.find_spec("c2pa") else None,
        frame_classifiers=frames,
        voice_classifier=voice,
        reverse_search=ReverseImageSearch(http, vision_key) if vision_key else None,
        text_signal=settings.ai_text_signal,
    )
    log.info(
        "ai_detect_enabled",
        c2pa=detector.credentials is not None,
        classifiers=[c.name for c in frames],
        voice=voice is not None,
        reverse_image=detector.reverse_search is not None,
        ai_text=settings.ai_text_signal,
    )
    return detector


def build_index(settings: Settings) -> FactCheckIndex | None:
    if not settings.factcheck_index_enabled:
        return None
    from app.matching.embeddings import SentenceTransformerEmbedder

    return PgFactCheckIndex(
        get_engine(settings.database_url), SentenceTransformerEmbedder(settings.embedding_model)
    )


def build_platforms(
    settings: Settings, http: httpx.AsyncClient, jobs: "JobStore"
) -> tuple[dict[Platform, "Messenger"], dict[Platform, MediaFetcher]]:
    """Messengers and media fetchers for every configured platform (web is always on)."""
    from app.core.jobs import WebMessenger, WebUploadFetcher
    from app.ingestion.telegram import TelegramMediaFetcher, TelegramMessenger
    from app.ingestion.whatsapp import WhatsAppClient

    messengers: dict[Platform, Messenger] = {Platform.WEB: WebMessenger(jobs)}
    fetchers: dict[Platform, MediaFetcher] = {Platform.WEB: WebUploadFetcher(jobs)}
    if token := _secret(settings.telegram_bot_token):
        tg = TelegramMessenger(token, settings.http_timeout_seconds)
        messengers[Platform.TELEGRAM] = tg
        fetchers[Platform.TELEGRAM] = TelegramMediaFetcher(tg)
    wa_token = _secret(settings.whatsapp_token)
    if wa_token and settings.whatsapp_phone_id:
        wa = WhatsAppClient(
            http, wa_token, settings.whatsapp_phone_id, settings.whatsapp_api_version
        )
        messengers[Platform.WHATSAPP] = wa
        fetchers[Platform.WHATSAPP] = wa
    from app.ingestion.meta_dm import MetaDMClient

    for platform, dm_token in (
        (Platform.INSTAGRAM, _secret(settings.instagram_token)),
        (Platform.MESSENGER, _secret(settings.messenger_page_token)),
    ):
        if dm_token and dm_token.strip():
            dm = MetaDMClient(http, dm_token.strip(), platform, settings.meta_api_version)
            messengers[platform] = dm
            fetchers[platform] = dm
    return messengers, fetchers


def build_media(
    settings: Settings,
    llm: LLMClient,
    http: httpx.AsyncClient,
    fetcher: MediaFetcher | None,
    fetchers: dict[Platform, MediaFetcher] | None = None,
) -> MediaProviders | None:
    if not settings.media_enabled:
        return None
    stt: SpeechToText | None = None
    downloader = None
    if isinstance(llm, GeminiMainLLM):
        stt = GeminiSTT(llm)  # no speech model to download
    elif importlib.util.find_spec("faster_whisper"):
        from app.modality.audio import FasterWhisperSTT

        stt = FasterWhisperSTT(settings.whisper_model)
    if importlib.util.find_spec("yt_dlp"):
        downloader = YtDlpDownloader(max_duration_s=settings.max_media_seconds)
    hashes = PgImageHashStore(get_engine(settings.database_url)) if settings.image_hash_db else None
    log.info(
        "media_enabled",
        stt=stt is not None,
        downloader=downloader is not None,
        image_hashes=hashes is not None,
    )
    return MediaProviders(
        llm=llm,
        fetcher=fetcher,
        fetchers=fetchers or {},
        stt=stt,
        hashes=hashes,
        http=http,
        downloader=downloader,
        ai=build_ai(settings, http),
    )


def build_deps(
    settings: Settings,
    http: httpx.AsyncClient,
    fetcher: MediaFetcher | None = None,
    fetchers: dict[Platform, MediaFetcher] | None = None,
) -> Deps:
    llm: LLMClient
    panel: tuple[JudgeSpec, ...]
    if api_key := _secret(settings.anthropic_api_key):
        claude = AnthropicLLM(
            api_key,
            settings.anthropic_model,
            max_retries=settings.http_max_retries,
            use_fallbacks=settings.llm_use_fallbacks,
        )
        llm, panel = claude, build_panel(settings, claude)
    elif gemini_key := _secret(settings.gemini_api_key):
        models = [m.strip() for m in settings.gemini_models.split(",") if m.strip()]
        gemini = GeminiMainLLM(http, gemini_key, models)
        llm = gemini
        panel = tuple(
            JudgeSpec(s.name, s.prompt, s.effort, gemini, f"google:{gemini.model}") for s in PANEL
        )
    else:
        raise ConfigError("ANTHROPIC_API_KEY or GEMINI_API_KEY is not set")
    return Deps(
        llm=llm,
        sources=build_sources(settings, http),
        config=PipelineConfig(
            max_claims=settings.max_claims,
            research_max_tool_calls=settings.research_max_tool_calls,
            research_time_budget_s=settings.research_time_budget_s,
            match_strong_threshold=settings.match_strong_threshold,
        ),
        index=build_index(settings),
        media=build_media(settings, llm, http, fetcher, fetchers),
        lid=build_lid(settings),
        panel=panel,
        ai=build_ai(settings, http) if settings.ai_text_signal else None,
        verdicts=build_verdict_cache(settings),
    )


def build_verdict_cache(settings: Settings) -> "VerdictCache | None":
    if not settings.verdict_cache_enabled:
        return None
    from app.matching.verdict_cache import RedisVerdictCache

    return RedisVerdictCache(settings.redis_url, ttl_s=settings.verdict_cache_ttl_days * 86400)


def build_extras(settings: Settings, llm: LLMClient) -> "Extras":
    from app.core.prefs import RedisPrefsStore
    from app.core.review import RedisReviewStore
    from app.respond.digest import RedisTrendStore
    from app.respond.translate import Translator
    from app.worker import Extras

    tts = supports = None
    if settings.tts_enabled and importlib.util.find_spec("gtts"):
        from app.respond.tts import GTTSVoice

        voice = GTTSVoice(Path(tempfile.gettempdir()))
        tts, supports = voice, voice.supports
    fast = llm.with_model(settings.fast_model) if isinstance(llm, AnthropicLLM) else llm
    return Extras(
        prefs=RedisPrefsStore(settings.redis_url),
        translator=Translator(fast),
        tts=tts,
        tts_supports=supports,
        reviews=RedisReviewStore(settings.redis_url),
        trends=RedisTrendStore(settings.redis_url) if settings.digest_enabled else None,
    )


def build_translator(settings: Settings) -> "Translator | None":
    """Translator for the webhooks' status messages (fast model). None without an API key."""
    from app.respond.translate import Translator

    api_key = _secret(settings.anthropic_api_key)
    if not api_key:
        return None
    llm = AnthropicLLM(
        api_key, settings.fast_model, max_retries=1, use_fallbacks=settings.llm_use_fallbacks
    )
    return Translator(llm)


def build_lid(settings: Settings) -> "LanguageDetector | None":
    if not settings.lid_model_path or not importlib.util.find_spec("fasttext"):
        return None
    from app.language.detect import FastTextDetector

    return FastTextDetector(settings.lid_model_path)
