import type { VocabularySetWithCardsDto } from "@verseup/core";
import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Add01Icon,
  Cancel01Icon,
  PlayIcon,
  Tick02Icon,
  TranslateIcon
} from "@hugeicons/core-free-icons";
import {
  fetchMySets,
  linkSetToAppointment,
  unlinkSetFromAppointment,
  VocabularyStudyDialog,
  type StudyDeckCard,
  type LocalQuizCard
} from "~/entities/vocabulary";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import { Loader } from "~/shared/ui/components/loader";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";

interface AppointmentVocabularyProps {
  appointmentId: number;
}

interface StudyTarget {
  title: string;
  deckCards: StudyDeckCard[];
  quizCards: LocalQuizCard[];
}

function toDeckCards(set: VocabularySetWithCardsDto): StudyDeckCard[] {
  return set.cards.map((card) => ({ id: card.id, term: card.term, definition: card.definition }));
}

function toQuizCards(set: VocabularySetWithCardsDto): LocalQuizCard[] {
  return set.cards.map((card) => ({
    id: card.id,
    term: card.term,
    definition: card.definition,
    distractors: card.distractors
  }));
}

export function AppointmentVocabulary({ appointmentId }: AppointmentVocabularyProps) {
  const [sets, setSets] = useState<VocabularySetWithCardsDto[] | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [study, setStudy] = useState<StudyTarget | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchMySets()
      .then((items) => {
        if (!cancelled) setSets(items);
      })
      .catch(() => {
        if (!cancelled) setSets([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const linkedSets = useMemo(
    () => (sets ?? []).filter((set) => set.linkedAppointmentIds.includes(appointmentId)),
    [sets, appointmentId]
  );
  const availableSets = useMemo(
    () => (sets ?? []).filter((set) => !set.linkedAppointmentIds.includes(appointmentId)),
    [sets, appointmentId]
  );
  const filteredAvailable = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return availableSets;
    return availableSets.filter((set) => set.title.toLowerCase().includes(query));
  }, [availableSets, search]);

  const allLinkedCards = useMemo<StudyDeckCard[]>(
    () => linkedSets.flatMap(toDeckCards),
    [linkedSets]
  );
  const allLinkedQuizCards = useMemo<LocalQuizCard[]>(
    () => linkedSets.flatMap(toQuizCards),
    [linkedSets]
  );

  function patchLink(setId: number, linked: boolean) {
    setSets((prev) =>
      prev
        ? prev.map((set) =>
            set.id === setId
              ? {
                  ...set,
                  linkedAppointmentIds: linked
                    ? [...new Set([...set.linkedAppointmentIds, appointmentId])]
                    : set.linkedAppointmentIds.filter((id) => id !== appointmentId)
                }
              : set
          )
        : prev
    );
  }

  async function attach(set: VocabularySetWithCardsDto) {
    setAttachOpen(false);
    setSearch("");
    setBusyId(set.id);
    patchLink(set.id, true);
    try {
      await linkSetToAppointment(set.id, appointmentId);
    } catch {
      patchLink(set.id, false);
    } finally {
      setBusyId(null);
    }
  }

  async function detach(set: VocabularySetWithCardsDto) {
    setBusyId(set.id);
    patchLink(set.id, false);
    try {
      await unlinkSetFromAppointment(set.id, appointmentId);
    } catch {
      patchLink(set.id, true);
    } finally {
      setBusyId(null);
    }
  }

  const hasSets = (sets?.length ?? 0) > 0;

  return (
    <section className="flex flex-col gap-3">
      <header className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[15px] font-medium tracking-tight text-primary">
          <Icon icon={TranslateIcon} size={16} className="text-text-secondary" />
          {m.vocabulary_lesson_title()}
          {linkedSets.length > 0 ? (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-background-secondary px-1.5 text-[11px] font-semibold text-text-secondary">
              {linkedSets.length}
            </span>
          ) : null}
        </h2>

        {hasSets ? (
          <Popover open={attachOpen} onOpenChange={setAttachOpen}>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="sm">
                <Icon icon={Add01Icon} size={16} />
                {m.vocabulary_lesson_attach()}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 p-2">
              <div className="px-1 pt-1 pb-2">
                <Input
                  variant="dark"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={m.vocabulary_lesson_attach_search()}
                  className="h-8"
                />
              </div>
              <div className="max-h-64 space-y-0.5 overflow-y-auto">
                {filteredAvailable.length === 0 ? (
                  <p className="px-3 py-6 text-center text-sm text-popup-text-muted">
                    {m.vocabulary_lesson_none_available()}
                  </p>
                ) : (
                  filteredAvailable.map((set) => (
                    <button
                      key={set.id}
                      type="button"
                      onClick={() => attach(set)}
                      className="flex w-full items-center gap-2 rounded-[12px] px-3 py-2 text-left text-sm text-popup-foreground transition-colors hover:bg-popup-muted"
                    >
                      <span className="min-w-0 flex-1 truncate font-medium">{set.title}</span>
                      <span className="shrink-0 text-xs text-popup-text-muted">
                        {set.cards.length}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </PopoverContent>
          </Popover>
        ) : null}
      </header>

      {sets === null ? (
        <div className="flex justify-center py-6">
          <Loader />
        </div>
      ) : !hasSets ? (
        <div className="flex flex-col items-center gap-3 rounded-[24px] border border-dashed border-border bg-background-secondary/40 px-4 py-7 text-center corner-superellipse/1.5">
          <p className="text-sm text-text-secondary">{m.vocabulary_lesson_no_sets()}</p>
          <Button asChild variant="outline" size="sm">
            <Link to={ROUTES.vocabulary.index}>
              <Icon icon={Add01Icon} size={16} />
              {m.vocabulary_lesson_create()}
            </Link>
          </Button>
        </div>
      ) : linkedSets.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-border bg-background-secondary/40 px-4 py-7 text-center corner-superellipse/1.5">
          <p className="text-sm font-medium text-primary">{m.vocabulary_lesson_empty()}</p>
          <p className="mt-1 text-xs text-text-secondary">{m.vocabulary_lesson_empty_hint()}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {linkedSets.map((set) => (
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
                onClick={() =>
                  setStudy({
                    title: set.title,
                    deckCards: toDeckCards(set),
                    quizCards: toQuizCards(set)
                  })
                }
              >
                <Icon icon={PlayIcon} size={15} />
                {m.vocabulary_lesson_study()}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={m.vocabulary_lesson_detach()}
                disabled={busyId === set.id}
                className="shrink-0 text-text-tertiary hover:text-destructive"
                onClick={() => detach(set)}
              >
                <Icon icon={Cancel01Icon} size={16} />
              </Button>
            </div>
          ))}

          {linkedSets.length > 1 && allLinkedCards.length > 0 ? (
            <Button
              type="button"
              variant="accent-secondary"
              className="mt-1.5 w-full"
              onClick={() =>
                setStudy({
                  title: m.vocabulary_lesson_title(),
                  deckCards: allLinkedCards,
                  quizCards: allLinkedQuizCards
                })
              }
            >
              <Icon icon={Tick02Icon} size={16} />
              {m.vocabulary_lesson_study_all()} · {allLinkedCards.length}
            </Button>
          ) : null}
        </div>
      )}

      <VocabularyStudyDialog
        open={study !== null}
        onOpenChange={(open) => {
          if (!open) setStudy(null);
        }}
        title={study?.title ?? ""}
        study={
          study ? { mode: "preview", cards: study.deckCards, quizCards: study.quizCards } : null
        }
      />
    </section>
  );
}
