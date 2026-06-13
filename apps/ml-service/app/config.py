"""Runtime configuration, read from environment variables.

All settings have sensible defaults so the service boots without an ``.env`` file.
"""

import os
from dataclasses import dataclass


def _flag(name: str, default: str = "true") -> bool:
    return os.getenv(name, default).strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    # NLP / embedding models
    spacy_model: str = os.getenv("SPACY_MODEL", "en_core_web_md")
    glove_model: str = os.getenv("GLOVE_MODEL", "glove-wiki-gigaword-100")
    enable_distractors: bool = _flag("ENABLE_DISTRACTORS", "true")

    # Keyterm extraction (Zipf-based filtering of overly common / noisy tokens)
    min_zipf: float = float(os.getenv("MIN_ZIPF", "1.5"))
    max_zipf: float = float(os.getenv("MAX_ZIPF", "5.2"))

    # Card generation
    max_cards_default: int = int(os.getenv("MAX_CARDS_DEFAULT", "20"))
    distractor_count: int = int(os.getenv("DISTRACTOR_COUNT", "3"))

    # Enrichment (translation) provider
    translation_provider: str = os.getenv("TRANSLATION_PROVIDER", "mymemory")
    mymemory_url: str = os.getenv("MYMEMORY_URL", "https://api.mymemory.translated.net/get")
    mymemory_email: str = os.getenv("MYMEMORY_EMAIL", "")
    request_timeout: float = float(os.getenv("ML_REQUEST_TIMEOUT", "8"))


settings = Settings()
