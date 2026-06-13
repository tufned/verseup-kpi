import {
  studentVocabularyDtoSchema,
  vocabularyGenerateResultDtoSchema,
  vocabularyQuizDtoSchema,
  vocabularySetWithCardsDtoSchema,
  type StudentVocabularyDto,
  type VocabularyCardStatus,
  type VocabularyGeneratedCardDto,
  type VocabularyQuizDto,
  type VocabularySetWithCardsDto
} from "@verseup/core";
import vocabularyApi, { type VocabularyQuizParams } from "../api/vocabulary.api";
import type { VocabularySetFormValues } from "../types/vocabulary.types";

export type SavedVocabularySetAction = "created" | "updated";

export interface SavedVocabularySetResult {
  set: VocabularySetWithCardsDto;
  action: SavedVocabularySetAction;
}

function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function validCards(values: VocabularySetFormValues) {
  return values.cards
    .map((card) => ({
      ...card,
      term: card.term.trim(),
      definition: card.definition.trim(),
      distractors: card.distractors ?? []
    }))
    .filter((card) => card.term.length > 0 && card.definition.length > 0);
}

/* ------------------------------- Tutor reads ------------------------------ */

export async function fetchMySets(): Promise<VocabularySetWithCardsDto[]> {
  const response = await vocabularyApi.getMySets();
  return response.map((set) => vocabularySetWithCardsDtoSchema.parse(set));
}

export async function fetchSetById(id: number): Promise<VocabularySetWithCardsDto> {
  const response = await vocabularyApi.getSetById(id);
  return vocabularySetWithCardsDtoSchema.parse(response);
}

export async function deleteVocabularySet(id: number): Promise<void> {
  await vocabularyApi.deleteSet(id);
}

export async function linkSetToAppointment(setId: number, appointmentId: number): Promise<void> {
  await vocabularyApi.linkAppointment(setId, appointmentId);
}

export async function unlinkSetFromAppointment(
  setId: number,
  appointmentId: number
): Promise<void> {
  await vocabularyApi.unlinkAppointment(setId, appointmentId);
}

/* ------------------------------- Tutor save ------------------------------- */

export async function saveVocabularySetFromForm(
  values: VocabularySetFormValues,
  existing: VocabularySetWithCardsDto | null
): Promise<SavedVocabularySetResult> {
  const cards = validCards(values);

  if (!existing) {
    const created = await vocabularyApi.createSet({
      title: values.title.trim(),
      description: emptyToNull(values.description),
      sourceLanguage: emptyToNull(values.sourceLanguage),
      targetLanguage: emptyToNull(values.targetLanguage),
      cards: cards.map((card) => ({
        term: card.term,
        definition: card.definition,
        distractors: card.distractors
      }))
    });

    return { set: vocabularySetWithCardsDtoSchema.parse(created), action: "created" };
  }

  await vocabularyApi.updateSet(existing.id, {
    title: values.title.trim(),
    description: emptyToNull(values.description),
    sourceLanguage: emptyToNull(values.sourceLanguage),
    targetLanguage: emptyToNull(values.targetLanguage)
  });

  await syncCards(existing, cards);

  const finalSet = await fetchSetById(existing.id);
  return { set: finalSet, action: "updated" };
}

async function syncCards(
  existing: VocabularySetWithCardsDto,
  cards: ReturnType<typeof validCards>
): Promise<void> {
  const keptIds = new Set<number>();
  const operations: Promise<unknown>[] = [];

  for (const card of cards) {
    if (card.id !== undefined) {
      keptIds.add(card.id);
      const previous = existing.cards.find((item) => item.id === card.id);
      if (previous && (previous.term !== card.term || previous.definition !== card.definition)) {
        operations.push(
          vocabularyApi.updateCard(card.id, { term: card.term, definition: card.definition })
        );
      }
    } else {
      operations.push(
        vocabularyApi.addCard(existing.id, {
          term: card.term,
          definition: card.definition,
          distractors: card.distractors
        })
      );
    }
  }

  for (const previous of existing.cards) {
    if (!keptIds.has(previous.id)) {
      operations.push(vocabularyApi.deleteCard(previous.id));
    }
  }

  await Promise.all(operations);
}

/* ------------------------------ ML generation ----------------------------- */

export async function generateCardsFromText(
  text: string,
  options: { sourceLanguage?: string; targetLanguage?: string; maxCards?: number } = {}
): Promise<VocabularyGeneratedCardDto[]> {
  const response = await vocabularyApi.generate({
    text,
    sourceLanguage: options.sourceLanguage || undefined,
    targetLanguage: options.targetLanguage || undefined,
    maxCards: options.maxCards
  });
  return vocabularyGenerateResultDtoSchema.parse(response).cards;
}

/* ------------------------------ Student reads ----------------------------- */

export async function fetchStudentVocabulary(token: string): Promise<StudentVocabularyDto> {
  const response = await vocabularyApi.getStudentVocabulary(token);
  return studentVocabularyDtoSchema.parse(response);
}

export async function fetchAppointmentVocabulary(
  token: string,
  appointmentId: number
): Promise<StudentVocabularyDto> {
  const response = await vocabularyApi.getAppointmentVocabulary(token, appointmentId);
  return studentVocabularyDtoSchema.parse(response);
}

export async function submitProgress(
  token: string,
  cardId: number,
  status: VocabularyCardStatus
): Promise<void> {
  await vocabularyApi.updateProgress(token, { cardId, status });
}

export async function fetchQuiz(
  token: string,
  params: VocabularyQuizParams = {}
): Promise<VocabularyQuizDto> {
  const response = await vocabularyApi.getQuiz(token, params);
  return vocabularyQuizDtoSchema.parse(response);
}
