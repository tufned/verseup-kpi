import {
  vocabularyMapper,
  type VocabularyCardDto,
  type VocabularySetWithCardsDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";

export const vocabularySetWithCardsInclude = {
  cards: {
    orderBy: { position: "asc" }
  },
  lessonLinks: {
    select: { appointmentId: true }
  }
} satisfies Prisma.VocabularySetInclude;

export type VocabularySetWithCards = Prisma.VocabularySetGetPayload<{
  include: typeof vocabularySetWithCardsInclude;
}>;

export type VocabularyCardRecord = Prisma.VocabularyCardGetPayload<true>;

export function parseDistractors(value: Prisma.JsonValue): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === "string");
}

const vocabularyMapperExtend = {
  ...vocabularyMapper,

  toCardRecordDTO(card: VocabularyCardRecord): VocabularyCardDto {
    return vocabularyMapper.toCardDTO({
      ...card,
      distractors: parseDistractors(card.distractors)
    });
  },

  toWithCardsDTO(set: VocabularySetWithCards): VocabularySetWithCardsDto {
    return vocabularyMapper.toSetWithCardsDTO({
      ...set,
      cards: set.cards.map((card) => ({
        ...card,
        distractors: parseDistractors(card.distractors)
      })),
      linkedAppointmentIds: set.lessonLinks.map((link) => link.appointmentId)
    });
  }
};

export default vocabularyMapperExtend;
