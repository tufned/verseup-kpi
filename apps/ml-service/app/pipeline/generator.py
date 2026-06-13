"""Pipeline orchestrator: raw text -> list of flashcards.

Ties the four stages together:
  1. preprocess  -> content lemmas
  2. keyterms    -> TF-IDF ranked terms
  3. distractors -> embedding neighbours (cosine similarity)
  4. enrich      -> translations for terms and distractor words
"""

import logging
from typing import List

from ..config import settings
from ..schemas import GeneratedCard
from .distractors import similar_words
from .enrich import translate_many
from .keyterms import rank_keyterms

logger = logging.getLogger("ml-service.generator")


class VocabularyGenerator:
    def generate(
        self,
        text: str,
        source_lang: str = "en",
        target_lang: str = "uk",
        max_cards: int = 20,
    ) -> List[GeneratedCard]:
        ranked = rank_keyterms(text, top_k=max_cards)
        if not ranked:
            return []

        terms = [term for term, _ in ranked]

        # Semantically-close English words per term (embedding cosine similarity).
        distractor_words = {
            term: (similar_words(term) if settings.enable_distractors else [])
            for term in terms
        }

        # Translate every word we need (terms + distractor candidates) in one pass.
        words_to_translate: List[str] = []
        for term in terms:
            words_to_translate.append(term)
            words_to_translate.extend(distractor_words[term])
        translations = translate_many(words_to_translate, source_lang, target_lang)

        cards: List[GeneratedCard] = []
        for term, score in ranked:
            definition = translations.get(term, term)

            distractors: List[str] = []
            for word in distractor_words.get(term, []):
                translated = translations.get(word, word)
                if (
                    translated
                    and translated.lower() != definition.lower()
                    and translated not in distractors
                ):
                    distractors.append(translated)

            cards.append(
                GeneratedCard(
                    term=term,
                    definition=definition,
                    distractors=distractors,
                    score=round(float(score), 4),
                )
            )

        return cards
