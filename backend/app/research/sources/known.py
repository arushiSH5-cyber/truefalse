"""Fact-checks the app already has, with no key: the vetted common myths (app/myths.py) and the
latest articles from fact-checkers' public feeds (the same feeds as the For you tab).

It is a fact-check source, so the pipeline looks here for every claim before the AI researches.
Matching is plain word overlap; the judges still decide whether a match is about the claim.
"""

import re
from datetime import UTC, datetime

import httpx

from app.core.logging import get_logger
from app.core.models import EvidenceDraft, SourceKind
from app.myths import MYTHS
from app.recommend import FeedCache, guess
from app.research.sources.base import clip
from app.research.tiers import tier_for_url

log = get_logger(__name__)

# Words that say nothing about what a claim is about.
_STOP = {
    "that", "this", "with", "from", "have", "will", "your", "they", "their", "there", "about",
    "been", "were", "when", "what", "which", "into", "than", "then", "them", "these", "those",
    "does", "doesn", "just", "only", "every", "some", "more", "most", "very", "fact", "check",
    "claim", "claims", "says", "said", "video", "photo", "image", "post", "posts", "viral",
    "shows", "show", "people", "really", "true", "false", "fake",
}  # fmt: skip


def words(text: str) -> set[str]:
    out = set()
    for w in re.findall(r"\w{4,}", text.lower()):
        if w in _STOP:
            continue
        out.add(w[:-1] if w.endswith("s") and len(w) > 4 else w)  # "vaccines" ~ "vaccine"
    return out


def overlap(query: set[str], text: set[str]) -> float:
    """Share of the query's words found in the text, 0 when fewer than two match."""
    hits = len(query & text)
    return hits / len(query) if query and hits >= 2 else 0.0


class KnownFactChecksSource:
    kind = SourceKind.FACTCHECK
    MIN_SCORE = 0.5  # half the claim's words; 0.4 let "hot water kills COVID" match "bleach"

    def __init__(
        self, client: httpx.AsyncClient, feeds: FeedCache | None = None, max_results: int = 3
    ) -> None:
        self._feeds = feeds or FeedCache(client)
        self._max = max_results

    async def search(self, query: str, language: str | None = None) -> list[EvidenceDraft]:
        q = words(query)
        if len(q) < 2:
            return []
        scored: list[tuple[float, EvidenceDraft]] = []
        for m in MYTHS:
            score = overlap(q, words(f"{m.myth} {' '.join(m.words)}"))
            if score >= self.MIN_SCORE:
                scored.append(
                    (
                        score + 0.1,  # vetted against the agency page: ahead of a tie
                        EvidenceDraft(
                            source=SourceKind.FACTCHECK,
                            tier=tier_for_url(m.url),
                            title=f"Myth: {m.myth}",
                            url=m.url,
                            quote=clip(f'Claim reviewed: "{m.myth}". Rating: False. {m.truth}'),
                            publisher=m.publisher,
                            rating="False",
                        ),
                    )
                )
        try:
            items = await self._feeds.items()
        except Exception as exc:  # feeds are a bonus; the myths above still count
            log.warning("known_feeds_failed", error=type(exc).__name__)
            items = []
        for item in items:
            score = overlap(q, words(f"{item.title} {item.summary}"))
            if score < self.MIN_SCORE:
                continue
            rec = guess(item)
            rating = {"false": "False", "misleading": "Misleading"}.get(rec.verdict)
            scored.append(
                (
                    score,
                    EvidenceDraft(
                        source=SourceKind.FACTCHECK,
                        tier=min(tier_for_url(item.url), 2),
                        title=item.title,
                        url=item.url,
                        quote=clip(f"Fact-check headline: {item.title}. {item.summary}"),
                        publisher=item.publisher,
                        published=(
                            datetime.fromtimestamp(item.published, UTC).date().isoformat()
                            if item.published
                            else None
                        ),
                        rating=rating,
                    ),
                )
            )
        scored.sort(key=lambda s: s[0], reverse=True)
        return [d for _, d in scored[: self._max]]
