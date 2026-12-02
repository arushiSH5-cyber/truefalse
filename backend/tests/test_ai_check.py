"""The stand-alone AI detector: combining signals, the vision model's weak opinion, the endpoint."""

import io
from pathlib import Path

import httpx
from fastapi.testclient import TestClient
from PIL import Image

from app.ai_detect.detector import AIDetector
from app.ai_detect.signals import AISignal, Strength
from app.ai_detect.standalone import AILook, check_media, look_signal
from app.api.web import get_feeds, get_limiter
from app.core.config import Settings, get_settings
from app.core.ratelimit import InMemoryRateLimiter
from app.main import create_app
from tests.fakes import FakeLLM


def _png(path: Path) -> Path:
    Image.new("RGB", (64, 48), "skyblue").save(path)
    return path


class FakeChecks(AIDetector):
    """A detector whose checks return fixed signals."""

    def __init__(self, signals: list[AISignal]) -> None:
        super().__init__(credentials=None, metadata=None)
        self._signals = signals

    async def check_image(self, path):  # type: ignore[no-untyped-def, override]
        return self._signals, []


def _weak(detector: str) -> AISignal:
    return AISignal(
        detector=detector, media="image", finding="ai_generated", strength=Strength.WEAK
    )


AI_LOOK = AILook(opinion="likely_ai", cues=["six fingers", "melted text"], explanation="e")


async def test_vision_opinion_alone_is_only_a_hint(tmp_path) -> None:
    llm = FakeLLM().queue("ai_look", AI_LOOK)
    r = await check_media(_png(tmp_path / "a.png"), "image", tmp_path, FakeChecks([]), llm)
    assert r.overall == "no_signal" and r.warnings == []  # one weak signal says nothing
    assert r.look == AI_LOOK and [s.detector for s in r.signals] == ["vision_llm"]
    assert "AI vision model (weak hint)" in r.checks_run
    assert llm.calls[0]["images"] == 1


async def test_vision_plus_another_weak_detector_is_possibly_ai(tmp_path) -> None:
    llm = FakeLLM().queue("ai_look", AI_LOOK)
    r = await check_media(
        _png(tmp_path / "a.png"), "image", tmp_path, FakeChecks([_weak("hive")]), llm
    )
    assert r.overall == "possibly_ai" and r.warnings
    assert r.headline.startswith("Some checks suggest")


async def test_strong_credential_wins_and_vision_failure_is_tolerated(tmp_path) -> None:
    strong = AISignal(
        detector="c2pa",
        media="image",
        finding="ai_generated",
        strength=Strength.STRONG,
        detail="Signed: made with AI.",
    )
    llm = FakeLLM()  # nothing queued: the vision call fails
    r = await check_media(_png(tmp_path / "a.png"), "image", tmp_path, FakeChecks([strong]), llm)
    assert r.overall == "likely_ai" and r.look is None and r.warnings == ["Signed: made with AI."]


def test_only_likely_ai_opinions_become_signals() -> None:
    assert look_signal("image", AI_LOOK)[0].strength is Strength.WEAK
    assert look_signal("image", AI_LOOK.model_copy(update={"opinion": "unsure"})) == []


def test_endpoint_checks_a_photo_and_rejects_other_files() -> None:
    app = create_app()

    class Feeds:
        http = httpx.AsyncClient()

    app.dependency_overrides.update(
        {
            get_settings: lambda: Settings(_env_file=None, web_checks_per_hour=5),  # type: ignore[call-arg]
            get_limiter: lambda: InMemoryRateLimiter(),
            get_feeds: lambda: Feeds(),
        }
    )
    client = TestClient(app)
    buf = io.BytesIO()
    Image.new("RGB", (32, 32), "white").save(buf, format="PNG")
    hdr = {"X-Client-Id": "client-abc-123"}
    ok = client.post(
        "/api/ai-check", headers=hdr, files={"file": ("p.png", buf.getvalue(), "image/png")}
    )
    assert ok.status_code == 200
    body = ok.json()  # no AI key in these settings: file checks only, no vision opinion
    assert body["overall"] == "no_signal" and body["look"] is None
    assert "File metadata" in body["checks_run"]
    bad = client.post("/api/ai-check", headers=hdr, files={"file": ("a.txt", b"hi", "text/plain")})
    assert bad.status_code == 415
