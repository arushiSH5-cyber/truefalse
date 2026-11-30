from app.recommend import FeedCache, FeedItem
from app.research.sources.known import KnownFactChecksSource, overlap, words


class _Feeds(FeedCache):
    def __init__(self, items: list[FeedItem]) -> None:
        self._fixed = items

    async def items(self) -> list[FeedItem]:
        return self._fixed


def _source(items: list[FeedItem] | None = None) -> KnownFactChecksSource:
    return KnownFactChecksSource(client=None, feeds=_Feeds(items or []))  # type: ignore[arg-type]


async def test_finds_vetted_myth() -> None:
    found = await _source().search("The MMR vaccine causes autism in children")
    assert found and found[0].publisher == "NHS" and found[0].rating == "False"


async def test_finds_newer_vetted_myths() -> None:
    flu = await _source().search("Getting the flu shot gives you the flu")
    assert flu and flu[0].publisher == "CDC" and "flu" in flu[0].url
    hiv = await _source().search("You can catch HIV by sharing food with someone")
    assert hiv and hiv[0].url.endswith("/hiv/causes/index.html")
    assert await _source().search("Washing hands with soap prevents infections") == []


async def test_finds_feed_fact_check() -> None:
    item = FeedItem(
        title="Fake video of Prince Harry shoving Meghan circulates online",
        url="https://fullfact.org/x",
        publisher="Full Fact",
        language="en",
        published=1795792399.0,
    )
    found = await _source([item]).search("Prince Harry shoves Meghan in a viral video")
    assert [d.url for d in found] == ["https://fullfact.org/x"]
    assert found[0].rating == "False" and found[0].published == "2026-11-27"


async def test_ignores_weak_overlap() -> None:
    assert await _source().search("Drinking hot water every 15 minutes kills the coronavirus") == []
    assert await _source().search("The Eiffel Tower is in Paris") == []


def test_overlap_needs_two_words() -> None:
    assert overlap(words("vaccine autism"), words("vaccines cause autism")) == 1.0
    assert overlap(words("vaccine safety"), words("vaccines cause autism")) == 0.0
