"""Stage 4 — Data Enrichment (translations / definitions).

Resolves a word to its target-language translation via an external provider.
The default provider is MyMemory (free, no API key). Results are cached and the
call degrades gracefully — on any failure the original word is returned so the
pipeline never breaks.
"""

import logging
from functools import lru_cache
from typing import Dict, Iterable

import requests

from ..config import settings

logger = logging.getLogger("ml-service.enrich")


@lru_cache(maxsize=8192)
def _translate_one(word: str, source: str, target: str) -> str:
    provider = settings.translation_provider.lower()
    if provider == "mymemory":
        return _mymemory(word, source, target)
    # Extension point: add "deepl" / "google" providers here (read keys from env).
    logger.warning("Unknown translation provider '%s'; returning source word", provider)
    return word


def _mymemory(word: str, source: str, target: str) -> str:
    params = {"q": word, "langpair": f"{source}|{target}"}
    if settings.mymemory_email:
        params["de"] = settings.mymemory_email

    try:
        response = requests.get(
            settings.mymemory_url, params=params, timeout=settings.request_timeout
        )
        response.raise_for_status()
        payload = response.json()
        translated = (payload.get("responseData") or {}).get("translatedText")
        if isinstance(translated, str) and translated.strip():
            return translated.strip()
    except Exception as exc:  # pragma: no cover - network dependent
        logger.warning("Translation failed for '%s': %s", word, exc)

    return word


def translate_many(words: Iterable[str], source: str, target: str) -> Dict[str, str]:
    """Translate a collection of words, de-duplicated and cached."""
    unique = list(dict.fromkeys(w for w in words if w))
    return {word: _translate_one(word, source, target) for word in unique}
