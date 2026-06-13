"""Stage 1 — Preprocessing & Normalization (NLP).

Tokenization, lemmatization (spaCy morphological analysis), stop-word removal,
named-entity removal (NER) and part-of-speech filtering so only meaningful
content words (Noun / Verb / Adj) survive. A Zipf-frequency band additionally
drops trivial A1 vocabulary and rare noise (Zipf's law).
"""

import logging
from functools import lru_cache
from typing import List

from ..config import settings

logger = logging.getLogger("ml-service.preprocess")

CONTENT_POS = {"NOUN", "VERB", "ADJ"}

try:  # Optional: Zipf-frequency filtering of overly common / rare tokens.
    from wordfreq import zipf_frequency as _zipf
except Exception:  # pragma: no cover - wordfreq is optional at runtime
    _zipf = None


@lru_cache(maxsize=1)
def _load_nlp():
    """Load the spaCy pipeline once. Fall back to a blank English pipeline
    (tokenizer + sentencizer only) if the configured model is unavailable, so
    the service degrades gracefully instead of crashing."""
    import spacy

    try:
        return spacy.load(settings.spacy_model)
    except Exception as exc:  # pragma: no cover - depends on installed models
        logger.warning(
            "spaCy model '%s' unavailable (%s); using blank English pipeline",
            settings.spacy_model,
            exc,
        )
        nlp = spacy.blank("en")
        if "sentencizer" not in nlp.pipe_names:
            nlp.add_pipe("sentencizer")
        return nlp


def _passes_zipf(lemma: str) -> bool:
    if _zipf is None:
        return True
    z = _zipf(lemma, "en")
    if z == 0.0:  # unknown to wordfreq -> keep (could be domain-specific)
        return True
    return settings.min_zipf <= z <= settings.max_zipf


def extract_sentences(text: str) -> List[List[str]]:
    """Return content lemmas grouped per sentence.

    Each inner list is the cleaned, lemmatized content words of one sentence —
    the unit of analysis for the TF-IDF stage.
    """
    nlp = _load_nlp()
    doc = nlp(text)

    entity_token_ids = set()
    for ent in getattr(doc, "ents", []):
        for token in ent:
            entity_token_ids.add(token.i)

    sentences: List[List[str]] = []
    for sent in doc.sents:
        lemmas: List[str] = []
        for token in sent:
            if token.i in entity_token_ids:
                continue
            if token.is_stop or token.is_punct or token.is_space:
                continue
            if not token.is_alpha:
                continue
            # POS info only exists when a tagger is present (full model).
            if token.pos_ and token.pos_ not in CONTENT_POS:
                continue

            lemma = (token.lemma_ or token.text).lower().strip()
            if len(lemma) < 3:
                continue
            if not _passes_zipf(lemma):
                continue

            lemmas.append(lemma)

        if lemmas:
            sentences.append(lemmas)

    return sentences
