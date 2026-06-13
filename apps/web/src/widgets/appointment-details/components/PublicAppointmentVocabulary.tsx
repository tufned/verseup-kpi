import { type StudentVocabularyDto, type VocabularyCardStatus } from "@verseup/core";
import { useEffect, useState } from "react";
import { TranslateIcon } from "@hugeicons/core-free-icons";
import { fetchAppointmentVocabulary, VocabularyStudySetList } from "~/entities/vocabulary";
import { m } from "~/paraglide/messages";
import { Icon } from "~/shared/ui/components/icon";

interface PublicAppointmentVocabularyProps {
  token: string;
  appointmentId: number;
}

/**
 * Read-only vocabulary attached to a lesson, shown to the student on the public
 * client portal. Renders nothing until there is at least one word so empty
 * lessons stay uncluttered.
 */
export function PublicAppointmentVocabulary({
  token,
  appointmentId
}: PublicAppointmentVocabularyProps) {
  const [data, setData] = useState<StudentVocabularyDto | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchAppointmentVocabulary(token, appointmentId)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      });
    return () => {
      cancelled = true;
    };
  }, [token, appointmentId]);

  function handleStatusChange(cardId: number, status: VocabularyCardStatus) {
    setData((prev) =>
      prev
        ? {
            ...prev,
            cards: prev.cards.map((card) => (card.id === cardId ? { ...card, status } : card))
          }
        : prev
    );
  }

  if (!data || data.total === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-[15px] font-medium tracking-tight text-primary">
        <Icon icon={TranslateIcon} size={16} className="text-text-secondary" />
        {m.vocabulary_lesson_title()}
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-background-secondary px-1.5 text-[11px] font-semibold text-text-secondary">
          {data.total}
        </span>
      </h2>
      <VocabularyStudySetList
        token={token}
        cards={data.cards}
        onStatusChange={handleStatusChange}
        allTitle={m.vocabulary_lesson_title()}
        allQuizParams={{ appointmentId }}
      />
    </section>
  );
}
