import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { ClientGroupWithMembersDto } from "@verseup/core";
import { ClientGroupDialog } from "~/entities/client-group/components/ClientGroupDialog";
import {
  deleteClientGroup,
  fetchClientGroupById,
  updateClientGroup
} from "~/entities/client-group/service/client-group.service";
import { useClientsStore } from "~/entities/client/model/clients.store";
import { PrivateNotePanel, useAutosaveNote } from "~/features/note-editor";
import { ClientGroupProfileHeader } from "~/widgets/client-group-profile-header";
import {
  EntityAppointmentsMobileButton,
  EntityAppointmentsPanel
} from "~/widgets/entity-appointments";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import { Loader } from "~/shared/ui/components/loader";
import { Logo } from "~/shared/ui/components/logo";

export const Route = createFileRoute("/_protected/_app/groups/$id")({
  component: GroupPage
});

function GroupPage() {
  const navigate = useNavigate();
  const { id } = Route.useParams();
  const groupId = parseInt(id, 10);

  const { clients, groups, addGroup, loadClients, loadGroups, removeGroup, updateGroup } =
    useClientsStore();
  const [group, setGroup] = useState<ClientGroupWithMembersDto | null>(null);
  const [isLoadingGroup, setIsLoadingGroup] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const storeGroup = groups.find((item) => item.id === groupId) ?? null;

    if (storeGroup) {
      setGroup(storeGroup);
      setIsLoadingGroup(false);
      return;
    }

    void (async () => {
      setIsLoadingGroup(true);
      try {
        const fetchedGroup = await fetchClientGroupById(groupId);
        setGroup(fetchedGroup);
        addGroup(fetchedGroup);
      } catch {
        setGroup(null);
      } finally {
        setIsLoadingGroup(false);
      }
    })();
  }, [addGroup, groupId, groups]);

  useEffect(() => {
    if (clients.length === 0) {
      void loadClients();
    }
  }, [clients.length, loadClients]);

  const saveNote = useCallback(
    async (value: string) => {
      if (!group) return;
      const updated = await updateClientGroup(
        group.id,
        { note: value || null },
        { members: group.members }
      );
      setGroup(updated);
      updateGroup(updated);
    },
    [group, updateGroup]
  );

  const { note, isSavingNote, handleNoteChange } = useAutosaveNote({
    initialValue: group?.note ?? "",
    resetKey: groupId,
    onSave: saveNote
  });

  function handleGroupSaved(
    updatedGroup: ClientGroupWithMembersDto,
    action: "created" | "updated"
  ) {
    if (action === "updated") {
      setGroup(updatedGroup);
      updateGroup(updatedGroup);
      void Promise.all([loadClients(), loadGroups()]);
    }
  }

  async function handleDelete() {
    if (!group) {
      return;
    }

    setIsDeleting(true);

    try {
      await deleteClientGroup(group.id);
      removeGroup(group.id);
      await Promise.all([loadClients(), loadGroups()]);
      setDeleteDialogOpen(false);
      await navigate({ to: ROUTES.appointments.index });
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoadingGroup) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <Loader size="lg" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8">
        <Logo icon ariaHidden className="h-10 opacity-20" />
        <p className="text-base text-text-secondary">{m.page_group_not_found()}</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex h-full overflow-hidden">
        <div className="flex h-full flex-1 flex-col overflow-y-auto">
          <ClientGroupProfileHeader group={group} onEdit={() => setEditDialogOpen(true)} />

          <section className="px-8 pb-8">
            <PrivateNotePanel
              key={group.id}
              value={note}
              isSaving={isSavingNote}
              onChange={handleNoteChange}
              label={m.group_tab_note()}
              addLabel={m.appointment_private_note_add()}
              placeholder={m.group_note_placeholder()}
            />
          </section>
        </div>

        <aside className="hidden w-[360px] shrink-0 overflow-y-auto border-l border-border px-6 py-8 lg:block">
          <EntityAppointmentsPanel scope={{ kind: "group", groupId: group.id }} />
        </aside>
      </div>

      <EntityAppointmentsMobileButton scope={{ kind: "group", groupId: group.id }} />

      <ClientGroupDialog
        isOpen={editDialogOpen}
        group={group}
        allClients={clients}
        allGroups={groups}
        onOpenChange={setEditDialogOpen}
        onSaved={handleGroupSaved}
        onDelete={() => {
          setEditDialogOpen(false);
          setDeleteDialogOpen(true);
        }}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title={m.group_delete_confirm_title()}
        description={m.group_delete_confirm_description()}
        confirmLabel={m.common_delete()}
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </>
  );
}
