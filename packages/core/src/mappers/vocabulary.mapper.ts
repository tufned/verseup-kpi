import type {
  VocabularyCardCreateDto,
  VocabularyCardDto,
  VocabularyCardUpdateDto,
  VocabularySetCreateDto,
  VocabularySetDto,
  VocabularySetUpdateDto,
  VocabularySetWithCardsDto
} from "../validation/vocabulary.schema.js";

type VocabularySetWithCardsSource = VocabularySetDto & {
  cards: VocabularyCardDto[];
  linkedAppointmentIds: number[];
};

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  const normalizedValue = value.trim();

  return normalizedValue.length > 0 ? normalizedValue : null;
}

function normalizeDistractors(distractors: string[] | undefined): string[] {
  if (!distractors) {
    return [];
  }

  return [...new Set(distractors.map((value) => value.trim()).filter(Boolean))];
}

function normalizeCardCreate(card: VocabularyCardCreateDto): VocabularyCardCreateDto {
  return {
    term: card.term.trim(),
    definition: card.definition.trim(),
    ...(card.position !== undefined ? { position: card.position } : {}),
    distractors: normalizeDistractors(card.distractors)
  };
}

const vocabularyMapper = {
  toCardDTO(data: VocabularyCardDto): VocabularyCardDto {
    return {
      id: data.id,
      setId: data.setId,
      term: data.term,
      definition: data.definition,
      position: data.position,
      distractors: normalizeDistractors(data.distractors),
      createdAt: data.createdAt,
      updatedAt: data.updatedAt
    };
  },

  toSetDTO(data: VocabularySetDto): VocabularySetDto {
    return {
      id: data.id,
      userId: data.userId,
      title: data.title,
      description: data.description,
      sourceLanguage: data.sourceLanguage,
      targetLanguage: data.targetLanguage,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt
    };
  },

  toSetWithCardsDTO(data: VocabularySetWithCardsSource): VocabularySetWithCardsDto {
    return {
      ...vocabularyMapper.toSetDTO(data),
      cards: data.cards.map((card) => vocabularyMapper.toCardDTO(card)),
      linkedAppointmentIds: [...data.linkedAppointmentIds]
    };
  },

  toCreateDTO(data: VocabularySetCreateDto): VocabularySetCreateDto {
    return {
      title: data.title.trim(),
      description: normalizeOptionalText(data.description),
      sourceLanguage: normalizeOptionalText(data.sourceLanguage),
      targetLanguage: normalizeOptionalText(data.targetLanguage),
      cards: (data.cards ?? []).map(normalizeCardCreate),
      appointmentIds: [...new Set(data.appointmentIds ?? [])]
    };
  },

  toUpdateDTO(data: VocabularySetUpdateDto): VocabularySetUpdateDto {
    const dto = {} as VocabularySetUpdateDto;

    if (data.title !== undefined) {
      dto.title = data.title.trim();
    }

    if (data.description !== undefined) {
      dto.description = normalizeOptionalText(data.description);
    }

    if (data.sourceLanguage !== undefined) {
      dto.sourceLanguage = normalizeOptionalText(data.sourceLanguage);
    }

    if (data.targetLanguage !== undefined) {
      dto.targetLanguage = normalizeOptionalText(data.targetLanguage);
    }

    return dto;
  },

  toCardCreateDTO(data: VocabularyCardCreateDto): VocabularyCardCreateDto {
    return normalizeCardCreate(data);
  },

  toCardUpdateDTO(data: VocabularyCardUpdateDto): VocabularyCardUpdateDto {
    const dto = {} as VocabularyCardUpdateDto;

    if (data.term !== undefined) {
      dto.term = data.term.trim();
    }

    if (data.definition !== undefined) {
      dto.definition = data.definition.trim();
    }

    if (data.position !== undefined) {
      dto.position = data.position;
    }

    if (data.distractors !== undefined) {
      dto.distractors = normalizeDistractors(data.distractors);
    }

    return dto;
  }
};

export default vocabularyMapper;
