"""Request/response models for the ML vocabulary service."""

from typing import List, Optional

from pydantic import BaseModel, Field


class GenerateRequest(BaseModel):
    text: str = Field(..., min_length=1)
    source_lang: str = "en"
    target_lang: str = "uk"
    max_cards: Optional[int] = Field(default=None, ge=1, le=100)


class GeneratedCard(BaseModel):
    term: str
    definition: str
    distractors: List[str] = []
    score: float = 0.0


class GenerateResponse(BaseModel):
    cards: List[GeneratedCard]
    count: int


class HealthResponse(BaseModel):
    status: str
    spacy_model: str
    glove_model: str
