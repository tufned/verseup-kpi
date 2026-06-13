import type { StudentVocabularyCardDto, VocabularyCardStatus } from "@verseup/core";
import { useMemo, useState } from "react";
import { PlayIcon, Tick02Icon, TranslateIcon } from "@hugeicons/core-free-icons";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import type { VocabularyQuizParams } from "../api/vocabulary.api";
import { VocabularyStudyDialog, type VocabularyStudyConfig } from "./VocabularyStudyDialog";

interface StudySetGroup {
  id: number;
  title: string;
  cards: StudentVocabularyCardDto[];
}

type StudyScope = { type: "all" } | { type: "set"; setId: number };

interface VocabularyStudySetListProps {
  token: string;
  /** Aggregated student cards (each carries its `setId`/`setTitle`). */
  cards: StudentVocabularyCardDto[];
  onStatusChange: (cardId: number, status: VocabularyCardStatus) => void;
  /** Title used for the "study all words" deck dialog. */
  allTitle?: string;
  /** Quiz scope for "study all" (e.g. `{ appointmentId }`); per-set uses `{ setId }`. */
  allQuizParams?: VocabularyQuizParams;
  className?: string;
}

function groupBySet(cards: StudentVocabularyCardDto[]): StudySetGroup[] {
  const groups = new Map<number, StudySetGroup>();
  for (const card of cards) {
    let group = groups.get(card.setId);
    if (!group) {
      group = { id: card.setId, title: card.setTitle, cards: [] };
      groups.set(card.setId, group);
    }
    group.cards.push(card);
  }
  return [...groups.values()];
}

/**
 * Read-only list of vocabulary sets ("packs") with an integrated study dialog
 * (flashcards + quiz). Shared by the student portal (all lessons) and the
 * lesson detail view (single lesson) — both feed it the aggregated cards.
 */
export function VocabularyStudySetList({
  token,
  cards,
  onStatusChange,
  allTitle,
  allQuizParams,
  className
}: VocabularyStudySetListProps) {
  const [scope, setScope] = useState<StudyScope | null>(null);

  const sets = useMemo(() => groupBySet(cards), [cards]);

  // Derive the active study target from the live card list so progress changes
  // made inside the dialog stay reflected while it is open.
  const active = useMemo<{ title: string; study: VocabularyStudyConfig } | null>(() => {
    if (!scope) return null;
    if (scope.type === "all") {
      return {
        title: allTitle ?? m.vocabulary_lesson_title(),
        study: { mode: "student", token, cards, quizParams: allQuizParams, onStatusChange }
      };
    }
    const set = sets.find((item) => item.id === scope.setId);
    if (!set) return null;
    return {
      title: set.title,
      study: {
        mode: "student",
        token,
        cards: set.cards,
        quizParams: { setId: set.id },
        onStatusChange
      }
    };
  }, [scope, sets, cards, token, allTitle, allQuizParams, onStatusChange]);

  if (sets.length === 0) {
    return null;
  }

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {sets.map((set) => (
        <div
          key={set.id}
          className="flex items-center gap-3 rounded-[20px] bg-background-secondary px-3 py-2.5 corner-superellipse/1.25"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-[12px] corner-superellipse/1.25 bg-background text-text-secondary">
            <Icon icon={TranslateIcon} size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-primary">{set.title}</p>
            <p className="text-xs text-text-secondary">
              {set.cards.length} {m.vocabulary_cards_count()}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={set.cards.length === 0}
            onClick={() => setScope({ type: "set", setId: set.id })}
          >
            <Icon icon={PlayIcon} size={15} />
            {m.vocabulary_lesson_study()}
          </Button>
        </div>
      ))}

      {sets.length > 1 && cards.length > 0 ? (
        <Button
          type="button"
          variant="accent-secondary"
          className="mt-1.5 w-full"
          onClick={() => setScope({ type: "all" })}
        >
          <Icon icon={Tick02Icon} size={16} />
          {m.vocabulary_lesson_study_all()} · {cards.length}
        </Button>
      ) : null}

      <VocabularyStudyDialog
        open={active !== null}
        onOpenChange={(open) => {
          if (!open) setScope(null);
        }}
        title={active?.title ?? ""}
        study={active?.study ?? null}
      />
    </div>
  );
}
