import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";

export interface StudyDeckCard {
  id: number;
  term: string;
  definition: string;
}

interface VocabularyStudyDeckProps {
  cards: StudyDeckCard[];
  className?: string;
}

/**
 * Self-contained flashcard flip deck for previewing/studying a set of cards.
 * Unlike the student deck, it does not persist progress — it is a read-only
 * study aid used by tutors directly inside a lesson.
 */
export function VocabularyStudyDeck({ cards, className }: VocabularyStudyDeckProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const total = cards.length;

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
  }, [total]);

  const go = useCallback(
    (offset: number) => {
      setFlipped(false);
      setIndex((prev) => {
        if (total === 0) return 0;
        const next = prev + offset;
        if (next < 0) return total - 1;
        if (next >= total) return 0;
        return next;
      });
    },
    [total]
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
      else if (event.key === " " || event.key === "Enter") {
        // Let buttons handle their own activation to avoid double-toggling.
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag === "BUTTON" || tag === "INPUT" || tag === "TEXTAREA") return;
        event.preventDefault();
        setFlipped((value) => !value);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const current = cards[index];

  if (!current) {
    return (
      <p className={cn("py-10 text-center text-sm text-text-secondary", className)}>
        {m.vocabulary_study_empty()}
      </p>
    );
  }

  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      <p className="text-xs font-medium tracking-wide text-text-tertiary">
        {index + 1} {m.vocabulary_of()} {total}
      </p>

      <div className="w-full" style={{ perspective: 1400 }}>
        <motion.button
          type="button"
          onClick={() => setFlipped((value) => !value)}
          className="relative h-60 w-full cursor-pointer outline-none"
          style={{ transformStyle: "preserve-3d" }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[28px] corner-superellipse/1.5 border border-border bg-background p-6 text-center shadow-sm"
            style={{ backfaceVisibility: "hidden" }}
          >
            <span className="text-[26px] leading-tight font-semibold tracking-tight text-primary">
              {current.term}
            </span>
            <span className="text-xs text-text-tertiary">{m.vocabulary_flip_hint()}</span>
          </div>
          <div
            className="absolute inset-0 flex items-center justify-center rounded-[28px] corner-superellipse/1.5 border border-accent/30 bg-accent/[0.08] p-6 text-center"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            <span className="text-xl leading-snug font-medium text-primary">
              {current.definition}
            </span>
          </div>
        </motion.button>
      </div>

      <div className="flex w-full items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => go(-1)}
          disabled={total < 2}
        >
          <Icon icon={ArrowLeft01Icon} />
        </Button>

        <div className="flex flex-1 flex-wrap items-center justify-center gap-1.5">
          {cards.map((card, cardIndex) => (
            <span
              key={card.id}
              className={cn(
                "h-1.5 rounded-full transition-all",
                cardIndex === index ? "w-5 bg-accent" : "w-1.5 bg-border"
              )}
            />
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => go(1)}
          disabled={total < 2}
        >
          <Icon icon={ArrowRight01Icon} />
        </Button>
      </div>
    </div>
  );
}
