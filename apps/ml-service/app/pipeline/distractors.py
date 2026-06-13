"""Stage 3 — Smart Distractor Generation (ML Core).

Pre-trained word embeddings (GloVe via Gensim) provide a vector space in which
cosine similarity surfaces semantically related words. For a target term these
"near neighbours" become pedagogically meaningful distractors (e.g. launch ->
initiate, begin) rather than random words.
"""

import logging
from functools import lru_cache
from typing import List, Optional

from ..config import settings

logger = logging.getLogger("ml-service.distractors")


@lru_cache(maxsize=1)
def _load_vectors():
    if not settings.enable_distractors:
        return None
    try:
        import gensim.downloader as api

        logger.info("Loading word embeddings '%s' ...", settings.glove_model)
        return api.load(settings.glove_model)
    except Exception as exc:  # pragma: no cover - depends on network/model cache
        logger.warning(
            "Embeddings '%s' unavailable (%s); distractors disabled",
            settings.glove_model,
            exc,
        )
        return None


def _is_variant(candidate: str, word: str) -> bool:
    """Drop trivial morphological variants (plural/inflection) of the word."""
    return candidate.startswith(word) or word.startswith(candidate)


def similar_words(word: str, top_n: Optional[int] = None) -> List[str]:
    """Return up to ``top_n`` semantically similar English words by cosine
    similarity in the embedding space."""
    top_n = top_n or settings.distractor_count
    vectors = _load_vectors()
    if vectors is None:
        return []

    key = word.lower()
    if key not in vectors:
        return []

    try:
        neighbours = vectors.most_similar(key, topn=top_n * 4)
    except Exception:  # pragma: no cover
        return []

    result: List[str] = []
    for candidate, _score in neighbours:
        cand = candidate.lower().strip()
        if cand == key or not cand.isalpha():
            continue
        if _is_variant(cand, key):
            continue
        if cand in result:
            continue
        result.append(cand)
        if len(result) >= top_n:
            break

    return result
