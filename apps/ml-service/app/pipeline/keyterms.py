"""Stage 2 — Keyterm Extraction (Statistical Analysis).

TF-IDF (Term Frequency – Inverse Document Frequency, scikit-learn) ranks the
specific vocabulary of a text. Each sentence is treated as a document so IDF is
well-defined for a single input; a term's importance is its maximum TF-IDF
weight across sentences.
"""

import logging
from typing import List, Tuple

from .preprocess import extract_sentences

logger = logging.getLogger("ml-service.keyterms")


def rank_keyterms(text: str, top_k: int) -> List[Tuple[str, float]]:
    sentences = extract_sentences(text)
    if not sentences:
        return []

    documents = [" ".join(sentence) for sentence in sentences]

    from sklearn.feature_extraction.text import TfidfVectorizer

    vectorizer = TfidfVectorizer(
        lowercase=True,
        token_pattern=r"(?u)\b\w\w\w+\b",  # keep tokens of length >= 3
        sublinear_tf=True,
    )

    try:
        matrix = vectorizer.fit_transform(documents)
    except ValueError:
        # Empty vocabulary (e.g. all tokens filtered out).
        return []

    terms = vectorizer.get_feature_names_out()
    # Max TF-IDF weight of each term across all sentences.
    scores = matrix.max(axis=0).toarray().ravel()

    ranked = sorted(zip(terms, scores), key=lambda pair: pair[1], reverse=True)
    return [(term, float(score)) for term, score in ranked[:top_k] if score > 0.0]
