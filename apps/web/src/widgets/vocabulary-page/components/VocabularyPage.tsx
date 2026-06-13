import type { VocabularySetWithCardsDto } from "@verseup/core";
import { useEffect, useState } from "react";
import { Add01Icon, Link04Icon } from "@hugeicons/core-free-icons";
import { VocabularySetDialog, deleteVocabularySet, fetchMySets } from "~/entities/vocabulary";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/shared/ui/components/card";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import { Icon } from "~/shared/ui/components/icon";
import { Loader } from "~/shared/ui/components/loader";

export function VocabularyPage() {
  const [sets, setSets] = useState<VocabularySetWithCardsDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSet, setEditingSet] = useState<VocabularySetWithCardsDto | null>(null);
  const [setToDelete, setSetToDelete] = useState<VocabularySetWithCardsDto | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    fetchMySets()
      .then((items) => {
        if (!cancelled) setSets(items);
      })
      .catch(() => {
        if (!cancelled) setSets([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function openCreate() {
    setEditingSet(null);
    setIsDialogOpen(true);
  }

  function openEdit(set: VocabularySetWithCardsDto) {
    setEditingSet(set);
    setIsDialogOpen(true);
  }

  function handleSaved(saved: VocabularySetWithCardsDto, action: "created" | "updated") {
    setSets((prev) =>
      action === "created"
        ? [saved, ...prev]
        : prev.map((item) => (item.id === saved.id ? saved : item))
    );
  }

  async function confirmDelete() {
    if (!setToDelete) return;
    await deleteVocabularySet(setToDelete.id);
    setSets((prev) => prev.filter((item) => item.id !== setToDelete.id));
    setSetToDelete(null);
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{m.vocabulary_title()}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{m.vocabulary_subtitle()}</p>
        </div>
        <Button variant="default" onClick={openCreate}>
          <Icon icon={Add01Icon} size={18} />
          {m.vocabulary_new_set()}
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader />
        </div>
      ) : sets.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-background-secondary p-10 text-center">
          <p className="text-lg font-medium text-foreground">{m.vocabulary_empty_title()}</p>
          <p className="mt-1 text-sm text-muted-foreground">{m.vocabulary_empty_description()}</p>
          <Button variant="default" className="mt-5" onClick={openCreate}>
            <Icon icon={Add01Icon} size={18} />
            {m.vocabulary_new_set()}
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map((set) => (
            <button key={set.id} type="button" className="text-left" onClick={() => openEdit(set)}>
              <Card className="h-full transition-colors hover:bg-background-secondary">
                <CardHeader>
                  <CardTitle className="truncate">{set.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>
                    {set.cards.length} {m.vocabulary_cards_count()}
                  </span>
                  <span className="flex items-center gap-1">
                    <Icon icon={Link04Icon} size={14} />
                    {set.linkedAppointmentIds.length}
                  </span>
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      )}

      <VocabularySetDialog
        isOpen={isDialogOpen}
        set={editingSet}
        onOpenChange={setIsDialogOpen}
        onSaved={handleSaved}
        onDelete={
          editingSet
            ? () => {
                setIsDialogOpen(false);
                setSetToDelete(editingSet);
              }
            : undefined
        }
      />

      <ConfirmDialog
        open={setToDelete !== null}
        title={m.vocabulary_delete_set_title()}
        description={m.vocabulary_delete_set_description()}
        confirmLabel={m.common_delete()}
        variant="destructive"
        onOpenChange={(open) => {
          if (!open) setSetToDelete(null);
        }}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
