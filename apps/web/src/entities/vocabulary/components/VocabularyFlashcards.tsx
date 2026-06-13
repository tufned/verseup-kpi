import { VocabularyCardStatus, type StudentVocabularyCardDto } from "@verseup/core";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft01Icon, ArrowRight01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { submitProgress } from "../service/vocabulary.service";

interface VocabularyFlashcardsProps {
  token: string;
  cards: StudentVocabularyCardDto[];
  onStatusChange: (cardId: number, status: VocabularyCardStatus) => void;
}

export function VocabularyFlashcards({ token, cards, onStatusChange }: VocabularyFlashcardsProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
  }, [cards.length]);

  const current = cards[index];

  if (!current) {
    return null;
  }

  function go(offset: number) {
    setFlipped(false);
    setIndex((prev) => {
      const next = prev + offset;
      if (next < 0) return cards.length - 1;
      if (next >= cards.length) return 0;
      return next;
    });
  }

  async function mark(status: VocabularyCardStatus) {
    onStatusChange(current.id, status);
    try {
      await submitProgress(token, current.id, status);
    } catch {
      // Optimistic update already applied; ignore transient failures.
    }
    if (cards.length > 1) {
      go(1);
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-text-secondary">
        {index + 1} {m.vocabulary_of()} {cards.length}
      </p>

      <div className="w-full" style={{ perspective: 1200 }}>
        <motion.button
          type="button"
          onClick={() => setFlipped((value) => !value)}
          className="relative h-56 w-full cursor-pointer"
          style={{ transformStyle: "preserve-3d" }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.4 }}
        >
          <div
            className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-border bg-background p-6 text-center"
            style={{ backfaceVisibility: "hidden" }}
          >
            <span className="text-2xl font-semibold text-primary">{current.term}</span>
            <span className="mt-4 text-xs text-text-secondary">{m.vocabulary_flip_hint()}</span>
          </div>
          <div
            className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-border bg-background-secondary p-6 text-center"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            <span className="text-xl font-medium text-primary">{current.definition}</span>
            <span className="mt-3 text-xs text-text-secondary">{current.setTitle}</span>
          </div>
        </motion.button>
      </div>

      <div className="flex w-full items-center justify-between gap-3">
        <Button type="button" variant="outline" size="icon" onClick={() => go(-1)}>
          <Icon icon={ArrowLeft01Icon} />
        </Button>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => mark(VocabularyCardStatus.Learning)}
          >
            {m.vocabulary_mark_review()}
          </Button>
          <Button
            type="button"
            variant="accent-secondary"
            size="sm"
            onClick={() => mark(VocabularyCardStatus.Known)}
          >
            <Icon icon={Tick02Icon} size={16} />
            {m.vocabulary_mark_known()}
          </Button>
        </div>

        <Button type="button" variant="outline" size="icon" onClick={() => go(1)}>
          <Icon icon={ArrowRight01Icon} />
        </Button>
      </div>

      <div className="flex flex-wrap justify-center gap-1">
        {cards.map((card, cardIndex) => (
          <span
            key={card.id}
            className={cn(
              "size-2 rounded-full",
              cardIndex === index
                ? "bg-primary"
                : card.status === VocabularyCardStatus.Known
                  ? "bg-accent-secondary"
                  : "bg-border"
            )}
          />
        ))}
      </div>
    </div>
  );
}
