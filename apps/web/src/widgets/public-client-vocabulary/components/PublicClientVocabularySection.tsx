import {
  VocabularyCardStatus,
  type StudentVocabularyCardDto,
  type StudentVocabularyDto
} from "@verseup/core";
import { useEffect, useState } from "react";
import { fetchStudentVocabulary, VocabularyStudySetList } from "~/entities/vocabulary";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Loader } from "~/shared/ui/components/loader";
import { Progress } from "~/shared/ui/components/progress";

interface PublicClientVocabularySectionProps {
  token: string;
  className?: string;
}

function recompute(cards: StudentVocabularyCardDto[]): StudentVocabularyDto {
  const total = cards.length;
  const known = cards.filter((card) => card.status === VocabularyCardStatus.Known).length;
  const progressPercent = total === 0 ? 0 : Math.round((known / total) * 100);
  return { cards, total, known, progressPercent };
}

export function PublicClientVocabularySection({
  token,
  className
}: PublicClientVocabularySectionProps) {
  const [data, setData] = useState<StudentVocabularyDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    fetchStudentVocabulary(token)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  function handleStatusChange(cardId: number, status: VocabularyCardStatus) {
    setData((prev) => {
      if (!prev) return prev;
      const cards = prev.cards.map((card) => (card.id === cardId ? { ...card, status } : card));
      return recompute(cards);
    });
  }

  if (isLoading) {
    return (
      <div className={cn("flex justify-center py-16", className)}>
        <Loader />
      </div>
    );
  }

  if (!data || data.total === 0) {
    return (
      <div
        className={cn(
          "rounded-3xl border border-border bg-background px-6 py-16 text-center",
          className
        )}
      >
        <p className="text-sm text-text-secondary">{m.vocabulary_student_empty()}</p>
      </div>
    );
  }

  return (
    <div className={cn("rounded-3xl border border-border bg-background p-5", className)}>
      <div className="flex items-center justify-between text-sm text-text-secondary">
        <span>{m.vocabulary_progress_label()}</span>
        <span>
          {data.known} / {data.total} {m.vocabulary_words_known()}
        </span>
      </div>
      <Progress value={data.progressPercent} className="mt-2" />

      <VocabularyStudySetList
        token={token}
        cards={data.cards}
        onStatusChange={handleStatusChange}
        allTitle={m.vocabulary_student_title()}
        className="mt-5"
      />
    </div>
  );
}
