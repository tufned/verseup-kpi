export interface VocabularyCardFormValue {
  id?: number;
  term: string;
  definition: string;
  distractors?: string[];
}

export interface VocabularySetFormValues {
  title: string;
  description: string;
  sourceLanguage: string;
  targetLanguage: string;
  cards: VocabularyCardFormValue[];
}
