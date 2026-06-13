import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { PanelRightCloseIcon, PanelRightOpenIcon } from "@hugeicons/core-free-icons";
import {
  getUserAppAccessState,
  type ClientDetailDto,
  type ClientDto,
  type ClientOfferingDetailsDto
} from "@verseup/core";
import {
  ClientDialog,
  archiveClient,
  deleteClient,
  fetchClientById,
  updateClient,
  useClientsStore
} from "~/entities/client";
import { ClientOfferingsSection } from "~/entities/client-offerings";
import { PrivateNotePanel, SimpleNoteEditor, useAutosaveNote } from "~/features/note-editor";
import { useSessionStore } from "~/features/session/model";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { Button } from "~/shared/ui/components/button";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import { ProtectedConfirmDialog } from "~/shared/ui/components/protected-confirm-dialog";
import { Loader } from "~/shared/ui/components/loader";
import { ClientProfileHeader } from "~/widgets/client-profile-header";
import { ClientBalanceHistoryTab } from "~/widgets/client-balance-history";
import {
  EntityAppointmentsMobileButton,
  EntityAppointmentsPanel
} from "~/widgets/entity-appointments";
import { Logo } from "~/shared/ui/components/logo";
import { Icon } from "~/shared/ui/components/icon";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/shared/ui/components/tabs";
import { cn } from "~/shared/lib/utils/cn";

export const Route = createFileRoute("/_protected/_app/clients/$id")({
  component: ClientPage
});

const APPOINTMENTS_PANEL_OPEN_STORAGE_KEY = "verseup:client-page:appointments-panel-open";
const BALANCE_HISTORY_OPEN_STORAGE_KEY = "verseup:client-page:balance-history-open";

function ClientPage() {
  const navigate = useNavigate();
  const { id } = Route.useParams();
  const search = useSearch({ strict: false }) as Record<string, unknown> | undefined;
  const clientId = parseInt(id, 10);

  const accessToken = useSessionStore((s) => s.accessToken);
  const user = useSessionStore((s) => s.user);
  const canUseStaff = user ? getUserAppAccessState(user).hasTeamsAccess : false;
  const {
    loadGroups,
    loadClients,
    groups,
    removeClient,
    updateClient: storeUpdateClient
  } = useClientsStore();

  const [client, setClient] = useState<ClientDetailDto | null>(null);
  const [isLoadingClient, setIsLoadingClient] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [isPreparingEditDialog, setIsPreparingEditDialog] = useState(false);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [shareOpenSignal, setShareOpenSignal] = useState(0);
  const [isBalanceHistoryOpen, setIsBalanceHistoryOpen] = useState(true);
  const [isAppointmentsPanelOpen, setIsAppointmentsPanelOpen] = useState(true);
  const [hasLoadedBalanceHistoryPreference, setHasLoadedBalanceHistoryPreference] = useState(false);
  const [hasLoadedAppointmentsPanelPreference, setHasLoadedAppointmentsPanelPreference] =
    useState(false);
  const loadedClientId = client?.id ?? null;
  const shouldOpenShare = search?.share === true || search?.share === "true";
  const shareRequest =
    typeof search?.shareRequest === "string" || typeof search?.shareRequest === "number"
      ? String(search.shareRequest)
      : "";

  const loadClient = useCallback(async () => {
    setIsLoadingClient(true);

    try {
      const response = await fetchClientById(clientId);
      setClient(response);
    } catch {
      setClient(null);
    } finally {
      setIsLoadingClient(false);
    }
  }, [clientId]);

  useEffect(() => {
    if (!accessToken) return;
    void loadClient();
  }, [accessToken, clientId, loadClient]);

  useEffect(() => {
    if (groups.length === 0) {
      void loadGroups();
    }
  }, [groups.length, loadGroups]);

  useEffect(() => {
    if (shouldOpenShare && loadedClientId !== null) {
      setShareOpenSignal((current) => current + 1);
    }
  }, [loadedClientId, shareRequest, shouldOpenShare]);

  useEffect(() => {
    const storedValue = window.localStorage.getItem(BALANCE_HISTORY_OPEN_STORAGE_KEY);

    if (storedValue !== null) {
      setIsBalanceHistoryOpen(storedValue === "true");
    }

    setHasLoadedBalanceHistoryPreference(true);
  }, []);

  useEffect(() => {
    if (!hasLoadedBalanceHistoryPreference) return;

    window.localStorage.setItem(BALANCE_HISTORY_OPEN_STORAGE_KEY, String(isBalanceHistoryOpen));
  }, [hasLoadedBalanceHistoryPreference, isBalanceHistoryOpen]);

  useEffect(() => {
    const storedValue = window.localStorage.getItem(APPOINTMENTS_PANEL_OPEN_STORAGE_KEY);

    if (storedValue !== null) {
      setIsAppointmentsPanelOpen(storedValue === "true");
    }

    setHasLoadedAppointmentsPanelPreference(true);
  }, []);

  useEffect(() => {
    if (!hasLoadedAppointmentsPanelPreference) return;

    window.localStorage.setItem(
      APPOINTMENTS_PANEL_OPEN_STORAGE_KEY,
      String(isAppointmentsPanelOpen)
    );
  }, [hasLoadedAppointmentsPanelPreference, isAppointmentsPanelOpen]);

  const saveNote = useCallback(
    async (value: string) => {
      if (!client) return;

      const updated = await updateClient(client.id, { note: value || null });
      storeUpdateClient(updated);
      setClient((currentClient) =>
        currentClient
          ? { ...currentClient, ...updated, clientOfferings: currentClient.clientOfferings }
          : currentClient
      );
    },
    [client, storeUpdateClient]
  );

  const { note, isSavingNote, handleNoteChange } = useAutosaveNote({
    initialValue: client?.note ?? "",
    resetKey: clientId,
    onSave: saveNote
  });

  const savePublicNote = useCallback(
    async (value: string) => {
      if (!client) return;

      const updated = await updateClient(client.id, { publicNote: value || null });
      storeUpdateClient(updated);
      setClient((currentClient) =>
        currentClient
          ? { ...currentClient, ...updated, clientOfferings: currentClient.clientOfferings }
          : currentClient
      );
    },
    [client, storeUpdateClient]
  );

  const {
    note: publicNote,
    isSavingNote: isSavingPublicNote,
    handleNoteChange: handlePublicNoteChange
  } = useAutosaveNote({
    initialValue: client?.publicNote ?? "",
    resetKey: clientId,
    onSave: savePublicNote
  });
  const requiresProtectedDeleteConfirm =
    client?.clientOfferings.some((clientOffering) => clientOffering.balance !== 0) ?? false;

  async function handleClientSaved(updated: ClientDto): Promise<void> {
    storeUpdateClient(updated);
    await Promise.all([loadClients(), loadGroups(), loadClient()]);
  }

  function handleClientOfferingUpdated(updatedClientOffering: ClientOfferingDetailsDto): void {
    setClient((currentClient) =>
      currentClient
        ? {
            ...currentClient,
            clientOfferings: currentClient.clientOfferings.map((clientOffering) =>
              clientOffering.id === updatedClientOffering.id
                ? updatedClientOffering
                : clientOffering
            )
          }
        : currentClient
    );
  }

  async function handleOpenEditDialog(): Promise<void> {
    if (editDialogOpen || isPreparingEditDialog) return;

    setIsPreparingEditDialog(true);

    try {
      if (groups.length === 0) {
        await loadGroups();
      }
      setEditDialogOpen(true);
    } finally {
      setIsPreparingEditDialog(false);
    }
  }

  async function handleDelete(): Promise<void> {
    if (!client) return;

    setIsDeleting(true);

    try {
      await deleteClient(client.id);
      removeClient(client.id);
      await Promise.all([loadClients(), loadGroups()]);
      setDeleteDialogOpen(false);
      await navigate({ to: ROUTES.appointments.index });
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleArchive(): Promise<void> {
    if (!client) return;

    setIsArchiving(true);

    try {
      await archiveClient(client.id);
      removeClient(client.id);
      await Promise.all([loadClients(), loadGroups()]);
      setArchiveDialogOpen(false);
      await navigate({ to: ROUTES.appointments.index });
    } finally {
      setIsArchiving(false);
    }
  }

  if (isLoadingClient) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <Loader size="lg" />
      </div>
    );
  }

  if (!client) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8">
        <Logo icon ariaHidden className="h-10 opacity-20" />
        <p className="text-base text-text-secondary">{m.page_student_not_found()}</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex h-full overflow-hidden">
        <div className="flex h-full flex-1 flex-col overflow-y-auto">
          <ClientProfileHeader
            client={client}
            openShareSignal={shareOpenSignal}
            onEdit={() => {
              void handleOpenEditDialog();
            }}
          />

          <ClientOfferingsSection
            client={client}
            groups={groups}
            showStaffAssignments={canUseStaff}
            onClientOfferingUpdated={handleClientOfferingUpdated}
          />

          <section className="px-8 pb-6">
            <PrivateNotePanel
              value={note}
              isSaving={isSavingNote}
              onChange={handleNoteChange}
              label={m.student_tab_note()}
              addLabel={m.appointment_private_note_add()}
              placeholder={m.student_note_placeholder()}
            />
          </section>

          <section className="flex-1 px-8 pb-8">
            <Tabs defaultValue="public-note">
              <TabsList variant="line" className="gap-3">
                <TabsTrigger value="public-note">{m.student_tab_public_note()}</TabsTrigger>
                <TabsTrigger value="balance-history">{m.student_tab_balance_history()}</TabsTrigger>
              </TabsList>

              <TabsContent value="public-note">
                <SimpleNoteEditor
                  value={publicNote}
                  isSaving={isSavingPublicNote}
                  onChange={handlePublicNoteChange}
                  placeholder={m.student_public_note_placeholder()}
                  decorateLinks
                  containerClassName="w-full"
                  editorClassName="text-base leading-7"
                  minHeightClassName="min-h-[160px]"
                />
              </TabsContent>

              <TabsContent value="balance-history">
                <ClientBalanceHistoryTab clientId={client.id} />
              </TabsContent>
            </Tabs>
          </section>
        </div>

        <aside
          className={cn(
            "relative hidden shrink-0 border-l border-border transition-[width] duration-300 lg:block",
            isAppointmentsPanelOpen ? "w-[360px]" : "w-14"
          )}
        >
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="absolute left-0 top-8 z-10 size-8 -translate-x-1/2 bg-background shadow-sm"
            aria-label={
              isAppointmentsPanelOpen
                ? m.entity_appointments_collapse()
                : m.entity_appointments_expand()
            }
            title={
              isAppointmentsPanelOpen
                ? m.entity_appointments_collapse()
                : m.entity_appointments_expand()
            }
            onClick={() => setIsAppointmentsPanelOpen((isOpen) => !isOpen)}
          >
            <Icon
              icon={isAppointmentsPanelOpen ? PanelRightCloseIcon : PanelRightOpenIcon}
              size={16}
            />
          </Button>

          {isAppointmentsPanelOpen ? (
            <div className="h-full overflow-y-auto px-6 py-8">
              <EntityAppointmentsPanel scope={{ kind: "client", clientId: client.id }} />
            </div>
          ) : (
            <div className="h-full overflow-hidden" aria-hidden="true" />
          )}
        </aside>
      </div>

      <EntityAppointmentsMobileButton scope={{ kind: "client", clientId: client.id }} />

      <ClientDialog
        isOpen={editDialogOpen}
        client={client}
        onOpenChange={setEditDialogOpen}
        onSaved={(updated) => {
          void handleClientSaved(updated);
        }}
        onClientOfferingUpdated={handleClientOfferingUpdated}
        onArchive={() => {
          setEditDialogOpen(false);
          setArchiveDialogOpen(true);
        }}
        onDelete={() => {
          setEditDialogOpen(false);
          setDeleteDialogOpen(true);
        }}
      />

      <ConfirmDialog
        open={archiveDialogOpen}
        onOpenChange={setArchiveDialogOpen}
        title={m.student_archive_confirm_title()}
        description={m.student_archive_confirm_description()}
        confirmLabel={m.common_archive()}
        isLoading={isArchiving}
        onConfirm={handleArchive}
      />

      {requiresProtectedDeleteConfirm ? (
        <ProtectedConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title={m.student_delete_confirm_title()}
          description={m.student_delete_confirm_description()}
          confirmLabel={m.common_delete()}
          confirmationValue={client.name}
          variant="destructive"
          isLoading={isDeleting}
          onConfirm={handleDelete}
        />
      ) : (
        <ConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title={m.student_delete_confirm_title()}
          description={m.student_delete_confirm_description()}
          confirmLabel={m.common_delete()}
          variant="destructive"
          isLoading={isDeleting}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}
