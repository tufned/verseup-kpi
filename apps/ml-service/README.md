# ML Intelligent Vocabulary & Quiz Generator

A Python/FastAPI microservice that turns raw text into vocabulary flashcards
(term + translation/definition) and quiz distractors.

## Pipeline

1. **Preprocessing & Normalization** (`pipeline/preprocess.py`) — spaCy
   tokenization + lemmatization, stop-word removal, named-entity removal (NER),
   POS filtering (Noun/Verb/Adj), Zipf-frequency band to drop A1 words.
2. **Keyterm Extraction** (`pipeline/keyterms.py`) — scikit-learn TF-IDF over
   sentences; terms ranked by max TF-IDF weight.
3. **Smart Distractors** (`pipeline/distractors.py`) — Gensim GloVe embeddings,
   cosine similarity → semantically close words.
4. **Enrichment** (`pipeline/enrich.py`) — translations via MyMemory (free, no
   key), cached, with graceful fallback.

## Run locally

```bash
cd apps/ml-service
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m spacy download en_core_web_md
uvicorn app.main:app --reload --port 8000
```

First `/generate` call downloads the GloVe model (~130 MB) into `~/gensim-data`.

## Run with Docker

```bash
docker compose up ml-service   # from the repo root
```

## API

- `GET /health` → `{ status, spacy_model, glove_model }`
- `POST /generate` → body `{ text, source_lang?, target_lang?, max_cards? }`,
  returns `{ cards: [{ term, definition, distractors, score }], count }`

```bash
curl -s localhost:8000/generate -H 'content-type: application/json' \
  -d '{"text":"I went to the biggest cities to launch the project.","target_lang":"uk"}'
```

Configuration: see `.env.example`.
