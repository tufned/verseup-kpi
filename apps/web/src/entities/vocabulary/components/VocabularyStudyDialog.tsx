import type { StudentVocabularyCardDto, VocabularyCardStatus } from "@verseup/core";
import { TranslateIcon } from "@hugeicons/core-free-icons";
import { m } from "~/paraglide/messages";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/shared/ui/components/dialog";
import { Icon } from "~/shared/ui/components/icon";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/shared/ui/components/tabs";
import type { VocabularyQuizParams } from "../api/vocabulary.api";
import { VocabularyFlashcards } from "./VocabularyFlashcards";
import { VocabularyQuiz, type LocalQuizCard } from "./VocabularyQuiz";
import { VocabularyStudyDeck, type StudyDeckCard } from "./VocabularyStudyDeck";

/**
 * Two ways to study a scope of words:
 * - `student`: progress-persisting flashcards + a backend-generated quiz (needs a token).
 * - `preview`: a read-only flip deck + a client-side quiz (tutor, no token/progress).
 */
export type VocabularyStudyConfig =
  | {
      mode: "student";
      token: string;
      cards: StudentVocabularyCardDto[];
      quizParams?: VocabularyQuizParams;
      onStatusChange: (cardId: number, status: VocabularyCardStatus) => void;
    }
  | {
      mode: "preview";
      cards: StudyDeckCard[];
      quizCards: LocalQuizCard[];
    };

interface VocabularyStudyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  study: VocabularyStudyConfig | null;
}

export function VocabularyStudyDialog({
  open,
  onOpenChange,
  title,
  study
}: VocabularyStudyDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent variant="light" className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg text-primary">
            <Icon icon={TranslateIcon} size={18} className="text-text-secondary" />
            <span className="truncate">{title}</span>
          </DialogTitle>
        </DialogHeader>

        {study ? (
          <Tabs defaultValue="flashcards" className="mt-1">
            <TabsList variant="default">
              <TabsTrigger value="flashcards">{m.vocabulary_tab_flashcards()}</TabsTrigger>
              <TabsTrigger value="quiz">{m.vocabulary_tab_quiz()}</TabsTrigger>
            </TabsList>

            <TabsContent value="flashcards" className="mt-5">
              {study.mode === "student" ? (
                <VocabularyFlashcards
                  token={study.token}
                  cards={study.cards}
                  onStatusChange={study.onStatusChange}
                />
              ) : (
                <VocabularyStudyDeck cards={study.cards} />
              )}
            </TabsContent>

            <TabsContent value="quiz" className="mt-5">
              {study.mode === "student" ? (
                <VocabularyQuiz token={study.token} params={study.quizParams} />
              ) : (
                <VocabularyQuiz localCards={study.quizCards} />
              )}
            </TabsContent>
          </Tabs>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
