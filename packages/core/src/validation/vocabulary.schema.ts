import { z } from "zod";
import { VocabularyCardStatus } from "../enums/index.js";

export const vocabularyCardStatusSchema = z.enum(VocabularyCardStatus);

/* -------------------------------------------------------------------------- */
/*                                   Cards                                     */
/* -------------------------------------------------------------------------- */

export const vocabularyCardDtoSchema = z
  .object({
    id: z.number().int().positive(),
    setId: z.number().int().positive(),
    term: z.string().min(1).max(255),
    definition: z.string().min(1).max(1000),
    position: z.number().int().min(0),
    distractors: z.array(z.string().min(1).max(255)),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date()
  })
  .strict();

export type VocabularyCardDto = z.infer<typeof vocabularyCardDtoSchema>;

export const vocabularyCardCreateDtoSchema = z
  .object({
    term: z.string().min(1).max(255),
    definition: z.string().min(1).max(1000),
    position: z.number().int().min(0).optional(),
    distractors: z.array(z.string().min(1).max(255)).max(10).optional()
  })
  .strict();

export type VocabularyCardCreateDto = z.infer<typeof vocabularyCardCreateDtoSchema>;

export const vocabularyCardUpdateDtoSchema = vocabularyCardCreateDtoSchema.partial().strict();

export type VocabularyCardUpdateDto = z.infer<typeof vocabularyCardUpdateDtoSchema>;

/* -------------------------------------------------------------------------- */
/*                                    Sets                                     */
/* -------------------------------------------------------------------------- */

export const vocabularySetDtoSchema = z
  .object({
    id: z.number().int().positive(),
    userId: z.number().int().positive(),
    title: z.string().min(1).max(255),
    description: z.string().max(2000).nullable(),
    sourceLanguage: z.string().max(50).nullable(),
    targetLanguage: z.string().max(50).nullable(),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date()
  })
  .strict();

export type VocabularySetDto = z.infer<typeof vocabularySetDtoSchema>;

export const vocabularySetWithCardsDtoSchema = vocabularySetDtoSchema
  .extend({
    cards: z.array(vocabularyCardDtoSchema),
    linkedAppointmentIds: z.array(z.number().int().positive())
  })
  .strict();

export type VocabularySetWithCardsDto = z.infer<typeof vocabularySetWithCardsDtoSchema>;

export const vocabularySetCreateDtoSchema = z
  .object({
    title: z.string().min(1).max(255),
    description: z.string().max(2000).nullable().optional(),
    sourceLanguage: z.string().max(50).nullable().optional(),
    targetLanguage: z.string().max(50).nullable().optional(),
    cards: z.array(vocabularyCardCreateDtoSchema).max(500).optional(),
    appointmentIds: z.array(z.number().int().positive()).max(100).optional()
  })
  .strict();

export type VocabularySetCreateDto = z.infer<typeof vocabularySetCreateDtoSchema>;

export const vocabularySetUpdateDtoSchema = z
  .object({
    title: z.string().min(1).max(255).optional(),
    description: z.string().max(2000).nullable().optional(),
    sourceLanguage: z.string().max(50).nullable().optional(),
    targetLanguage: z.string().max(50).nullable().optional()
  })
  .strict();

export type VocabularySetUpdateDto = z.infer<typeof vocabularySetUpdateDtoSchema>;

export const vocabularySetLinkCreateDtoSchema = z
  .object({
    appointmentId: z.number().int().positive()
  })
  .strict();

export type VocabularySetLinkCreateDto = z.infer<typeof vocabularySetLinkCreateDtoSchema>;

/* -------------------------------------------------------------------------- */
/*                          Student-facing vocabulary                         */
/* -------------------------------------------------------------------------- */

export const vocabularyProgressUpdateDtoSchema = z
  .object({
    cardId: z.number().int().positive(),
    status: vocabularyCardStatusSchema
  })
  .strict();

export type VocabularyProgressUpdateDto = z.infer<typeof vocabularyProgressUpdateDtoSchema>;

export const studentVocabularyCardDtoSchema = z
  .object({
    id: z.number().int().positive(),
    term: z.string().min(1).max(255),
    definition: z.string().min(1).max(1000),
    status: vocabularyCardStatusSchema,
    setId: z.number().int().positive(),
    setTitle: z.string()
  })
  .strict();

export type StudentVocabularyCardDto = z.infer<typeof studentVocabularyCardDtoSchema>;

export const studentVocabularyDtoSchema = z
  .object({
    cards: z.array(studentVocabularyCardDtoSchema),
    total: z.number().int().min(0),
    known: z.number().int().min(0),
    progressPercent: z.number().int().min(0).max(100)
  })
  .strict();

export type StudentVocabularyDto = z.infer<typeof studentVocabularyDtoSchema>;

/* -------------------------------------------------------------------------- */
/*                                    Quiz                                     */
/* -------------------------------------------------------------------------- */

export const vocabularyQuizQuestionDtoSchema = z
  .object({
    cardId: z.number().int().positive(),
    term: z.string().min(1).max(255),
    options: z.array(z.string()).min(2).max(4),
    correctIndex: z.number().int().min(0).max(3)
  })
  .strict();

export type VocabularyQuizQuestionDto = z.infer<typeof vocabularyQuizQuestionDtoSchema>;

export const vocabularyQuizDtoSchema = z
  .object({
    questions: z.array(vocabularyQuizQuestionDtoSchema)
  })
  .strict();

export type VocabularyQuizDto = z.infer<typeof vocabularyQuizDtoSchema>;

export const vocabularyQuizQuerySchema = z
  .object({
    setId: z.coerce.number().int().positive().optional(),
    appointmentId: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().min(1).max(50).optional()
  })
  .strict();

export type VocabularyQuizQuery = z.infer<typeof vocabularyQuizQuerySchema>;

/* -------------------------------------------------------------------------- */
/*                     ML generation (text -> draft cards)                    */
/* -------------------------------------------------------------------------- */

export const vocabularyGenerateRequestDtoSchema = z
  .object({
    text: z.string().min(1).max(20_000),
    sourceLanguage: z.string().min(2).max(10).optional(),
    targetLanguage: z.string().min(2).max(10).optional(),
    maxCards: z.number().int().min(1).max(100).optional()
  })
  .strict();

export type VocabularyGenerateRequestDto = z.infer<typeof vocabularyGenerateRequestDtoSchema>;

export const vocabularyGeneratedCardDtoSchema = z
  .object({
    term: z.string().min(1).max(255),
    definition: z.string().max(1000),
    distractors: z.array(z.string().min(1).max(255))
  })
  .strict();

export type VocabularyGeneratedCardDto = z.infer<typeof vocabularyGeneratedCardDtoSchema>;

export const vocabularyGenerateResultDtoSchema = z
  .object({
    cards: z.array(vocabularyGeneratedCardDtoSchema)
  })
  .strict();

export type VocabularyGenerateResultDto = z.infer<typeof vocabularyGenerateResultDtoSchema>;
