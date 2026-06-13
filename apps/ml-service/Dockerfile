FROM python:3.11-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# System deps required to build some scientific wheels.
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install -r requirements.txt \
    && python -m spacy download en_core_web_md

# Optional: pre-cache GloVe embeddings into the image (~130 MB) for fast first
# request. Left commented to keep the image small; otherwise the model is
# downloaded lazily on the first /generate call into ~/gensim-data.
# RUN python -c "import gensim.downloader as api; api.load('glove-wiki-gigaword-100')"

COPY app ./app

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
