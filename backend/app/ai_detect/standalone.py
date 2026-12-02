"""The stand-alone AI detector: "was this picture, video or voice made or changed with AI?"

Runs every configured detector (Content Credentials, metadata, paid or local classifiers,
reverse image search) plus the vision model's own look at the picture, and combines them with
the same rules as checks (`AIReport`): one strong signal or two independent weak ones are needed
before users are told it is likely or possibly AI. The vision model's opinion is always weak:
AI pictures are often impossible to spot by eye.
"""

from pathlib import Path
from typing import Literal

from pydantic import BaseModel, Field

from app.ai_detect.detector import AIDetector
from app.ai_detect.signals import AIReport, AISignal, MediaKind, Overall, Strength
from app.core import prompts
from app.core.llm import ImageInput, StructuredLLM
from app.core.logging import get_logger
from app.core.models import EvidenceDraft
from app.modality.media import compress_image
from app.modality.video import extract_frames

log = get_logger(__name__)

VIDEO_FRAMES_FOR_LOOK = 4

HEADLINES: dict[Overall, str] = {
    "likely_ai": "This was very likely made with AI.",
    "possibly_ai": "Some checks suggest this may have been made or changed with AI.",
    "recycled": "This picture was online before. It may be old or from a different event.",
    "edited": "This file was changed after it was made.",
    "no_signal": "We found no sign of AI. That does not prove it is real.",
}


class AILook(BaseModel):
    opinion: Literal["likely_ai", "likely_real", "unsure"]
    cues: list[str] = Field(description="Visible cues of AI generation or editing; empty if none")
    explanation: str


class AICheckResult(BaseModel):
    media: MediaKind
    overall: Overall
    headline: str
    warnings: list[str]  # what the normal check would tell users
    signals: list[AISignal]  # every finding, weak ones included
    look: AILook | None = None  # the vision model's own opinion (a weak hint)
    sources: list[EvidenceDraft] = Field(default_factory=list)  # earlier copies online
    checks_run: list[str]  # which detectors were available on this server


def checks_run(
    detector: AIDetector | None, llm: StructuredLLM | None, media: MediaKind
) -> list[str]:
    out = []
    if detector and detector.credentials:
        out.append("Content Credentials (C2PA)")
    if detector and detector.metadata:
        out.append("File metadata")
        if media != "audio" and detector.frame_classifiers:
            out += [c.name for c in detector.frame_classifiers]
        if media != "audio" and detector.reverse_search:
            out.append("Reverse image search")
        if media == "audio" and detector.voice_classifier:
            out.append(detector.voice_classifier.name)
    if llm and media != "audio":
        out.append("AI vision model (weak hint)")
    return out


async def look(llm: StructuredLLM, images: list[ImageInput]) -> AILook:
    many = len(images) > 1
    return await llm.structured(
        stage="ai_look",
        system=prompts.render("ai_look.v1"),
        user=f"These are {len(images)} frames from one video." if many else "Here is the picture.",
        output=AILook,
        effort="low",
        images=images,
    )


def look_signal(media: MediaKind, found: AILook) -> list[AISignal]:
    if found.opinion != "likely_ai":
        return []
    return [
        AISignal(
            detector="vision_llm",
            media=media,
            finding="ai_generated",
            strength=Strength.WEAK,
            detail=f"The AI vision model saw signs of AI: {', '.join(found.cues[:3])}.",
        )
    ]


async def check_media(
    path: Path,
    media: MediaKind,
    workdir: Path,
    detector: AIDetector | None,
    llm: StructuredLLM | None,
) -> AICheckResult:
    signals: list[AISignal] = []
    sources: list[EvidenceDraft] = []
    images: list[ImageInput] = []
    if media == "image":
        if detector:
            signals, sources = await detector.check_image(path)
        images = [compress_image(path)]
    elif media == "video":
        frames = await extract_frames(path, workdir)
        if detector:
            signals, sources = await detector.check_video(path, [f.path for f in frames])
        step = max(1, len(frames) // VIDEO_FRAMES_FOR_LOOK)
        images = [compress_image(f.path, 1024) for f in frames[::step][:VIDEO_FRAMES_FOR_LOOK]]
    elif detector:
        signals = await detector.check_audio(path)

    found: AILook | None = None
    if llm and images:
        try:
            found = await look(llm, images)
            signals += look_signal(media, found)
        except Exception as exc:  # the other checks still answer
            log.warning("ai_look_failed", error=str(exc))
    report = AIReport(signals=signals)
    return AICheckResult(
        media=media,
        overall=report.overall,
        headline=HEADLINES[report.overall],
        warnings=report.user_warnings(),
        signals=signals,
        look=found,
        sources=sources[:4],
        checks_run=checks_run(detector, llm if found else None, media),  # only what ran
    )
