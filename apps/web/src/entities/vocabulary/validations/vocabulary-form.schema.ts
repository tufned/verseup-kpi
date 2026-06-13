import { z } from "zod";

export const vocabularyCardFormSchema = z.object({
  id: z.number().int().positive().optional(),
  term: z.string().max(255),
  definition: z.string().max(1000),
  distractors: z.array(z.string()).optional()
});

export const vocabularySetFormSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(2000),
  sourceLanguage: z.string().max(50),
  targetLanguage: z.string().max(50),
  cards: z.array(vocabularyCardFormSchema)
});

export type VocabularySetFormSchema = z.infer<typeof vocabularySetFormSchema>;
