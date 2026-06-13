"""Verseup ML Intelligent Vocabulary & Quiz Generator (NLP microservice).

Turns raw text into flashcards (term + translation/definition) and quiz
distractors using a classic NLP pipeline: spaCy lemmatization + NER/stop-word
filtering, scikit-learn TF-IDF keyterm extraction, Gensim GloVe cosine-similarity
distractors, and an external translation provider for enrichment.
"""

import logging

from fastapi import FastAPI, HTTPException

from .config import settings
from .pipeline.generator import VocabularyGenerator
from .schemas import GenerateRequest, GenerateResponse, HealthResponse

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ml-service")

app = FastAPI(title="Verseup ML Vocabulary Service", version="1.0.0")
generator = VocabularyGenerator()


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        spacy_model=settings.spacy_model,
        glove_model=settings.glove_model,
    )


@app.post("/generate", response_model=GenerateResponse)
def generate(request: GenerateRequest) -> GenerateResponse:
    if not request.text.strip():
        raise HTTPException(status_code=422, detail="text must not be empty")

    cards = generator.generate(
        text=request.text,
        source_lang=request.source_lang,
        target_lang=request.target_lang,
        max_cards=request.max_cards or settings.max_cards_default,
    )
    return GenerateResponse(cards=cards, count=len(cards))
