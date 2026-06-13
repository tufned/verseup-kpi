import { createFileRoute, getRouteApi, useNavigate } from "@tanstack/react-router";
import { PanelRightCloseIcon, PanelRightOpenIcon } from "@hugeicons/core-free-icons";
import type {
  ClientDetailDto,
  ClientDto,
  ClientOfferingDetailsDto,
  Currency,
  PublicStaffClientUpdateDto,
  PublicStaffDto
} from "@verseup/core";
import { OfferingBillingMode, OfferingType, StaffCompensationMode } from "@verseup/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClientDialog,
  type ClientDialogSaveContext,
  type ClientFormValues
} from "~/entities/client";
import {
  archivePublicStaffClient,
  fetchPublicStaff,
  fetchPublicStaffClientById,
  updatePublicStaffClientById,
  usePublicStaffStore
} from "~/entities/staff";
import { ClientOfferingsSection } from "~/entities/client-offerings";
import { formatPrice } from "~/entities/offering";
import { PrivateNotePanel, SimpleNoteEditor, useAutosaveNote } from "~/features/note-editor";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import logger from "~/shared/lib/utils/logger";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import { LinkBadge } from "~/shared/ui/components/link-badge";
import { Loader } from "~/shared/ui/components/loader";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Logo } from "~/shared/ui/components/logo";
import { cn } from "~/shared/lib/utils/cn";
import { ClientProfileHeader } from "~/widgets/client-profile-header";
import {
  EntityAppointmentsMobileButton,
  EntityAppointmentsPanel
} from "~/widgets/entity-appointments";

const staffRouteApi = getRouteApi("/s/$staffToken");
const APPOINTMENTS_PANEL_OPEN_STORAGE_KEY = "verseup:staff-client-page:appointments-panel-open";

export const Route = createFileRoute("/s/$staffToken/clients/$clientId")({
  component: StaffPublicClientPage
});

interface StaffClientGroup {
  id: number;
  title: string;
  offeringId: number | null;
  staff: {
    id: number;
    name: string;
    avatar: string | null;
  };
  links: string[];
  members: Array<{ id: number; name: string; avatar: string | null }>;
}

function StaffPublicClientPage() {
  const loaderData = staffRouteApi.useLoaderData();
  const navigate = useNavigate();
  const { clientId } = Route.useParams();
  const storeStaff = usePublicStaffStore((state) => state.staff);
  const setStaff = usePublicStaffStore((state) => state.setStaff);
  const staff =
    storeStaff?.publicToken === loaderData?.access?.staff?.publicToken ? storeStaff : null;
  const parsedClientId = Number(clientId);

  const [client, setClient] = useState<ClientDetailDto | null>(null);
  const [isLoadingClient, setIsLoadingClient] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [isArchivingClient, setIsArchivingClient] = useState(false);
  const [isAppointmentsPanelOpen, setIsAppointmentsPanelOpen] = useState(true);
  const [hasLoadedAppointmentsPanelPreference, setHasLoadedAppointmentsPanelPreference] =
    useState(false);

  const isValidClientId = Number.isInteger(parsedClientId) && parsedClientId > 0;

  const loadClient = useCallback(async () => {
    if (!staff || !isValidClientId) {
      setClient(null);
      setIsLoadingClient(false);
      return;
    }

    setIsLoadingClient(true);

    try {
      const response = await fetchPublicStaffClientById(staff.publicToken, parsedClientId);
      setClient(response);
    } catch {
      setClient(null);
    } finally {
      setIsLoadingClient(false);
    }
  }, [isValidClientId, parsedClientId, staff]);

  useEffect(() => {
    void loadClient();
  }, [loadClient]);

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

  const groups = useMemo(() => (staff ? buildStaffClientGroups(staff) : []), [staff]);
  const dialogOfferings = useMemo(() => (staff ? buildStaffOfferings(staff) : []), [staff]);
  const staffAppointmentContext = useMemo(
    () => (staff ? { staff, staffToken: staff.publicToken } : undefined),
    [staff]
  );

  const compensationByOffering = useMemo(() => {
    const map = new Map<number, { mode: StaffCompensationMode; value: number }>();

    for (const compensation of staff?.compensations ?? []) {
      map.set(compensation.offeringId, {
        mode: compensation.mode,
        value: compensation.value
      });
    }

    return map;
  }, [staff]);

  const renderStaffPayout = useCallback(
    (clientOffering: ClientOfferingDetailsDto, price: number, currency: Currency) => {
      const compensation = compensationByOffering.get(clientOffering.offeringId);

      if (!compensation || compensation.value === 0) {
        return "—";
      }

      const amount =
        compensation.mode === StaffCompensationMode.Fixed
          ? compensation.value
          : Math.round(price * compensation.value) / 100;

      return formatPrice(amount, currency);
    },
    [compensationByOffering]
  );

  const groupLinkSections = useMemo(() => {
    if (!client) return [];

    return groups
      .filter(
        (group) => group.links.length > 0 && group.members.some((member) => member.id === client.id)
      )
      .map((group) => {
        const clientOffering = client.clientOfferings.find(
          (item) => item.offeringId === group.offeringId
        );

        return {
          group,
          offeringTitle: clientOffering?.offering.title ?? null
        };
      })
      .filter((section) => section.offeringTitle !== null);
  }, [client, groups]);

  const saveNote = useCallback(
    async (value: string) => {
      if (!client || !staff) return;

      const updated = await updatePublicStaffClientById(staff.publicToken, client.id, {
        note: value || null
      });
      setClient(updated);
    },
    [client, staff]
  );

  const { note, isSavingNote, handleNoteChange } = useAutosaveNote({
    initialValue: client?.note ?? "",
    resetKey: parsedClientId,
    onSave: saveNote
  });

  const savePublicNote = useCallback(
    async (value: string) => {
      if (!client || !staff) return;

      const updated = await updatePublicStaffClientById(staff.publicToken, client.id, {
        publicNote: value || null
      });
      setClient(updated);
    },
    [client, staff]
  );

  const {
    note: publicNote,
    isSavingNote: isSavingPublicNote,
    handleNoteChange: handlePublicNoteChange
  } = useAutosaveNote({
    initialValue: client?.publicNote ?? "",
    resetKey: parsedClientId,
    onSave: savePublicNote
  });

  const loadClientDetail = useCallback(
    (id: number) => {
      if (!staff) {
        return Promise.reject(new Error("Staff context is not available"));
      }

      return fetchPublicStaffClientById(staff.publicToken, id);
    },
    [staff]
  );

  const saveClient = useCallback(
    async (
      values: ClientFormValues,
      existing: ClientDto | null,
      context: ClientDialogSaveContext
    ) => {
      if (!staff || !existing) {
        throw new Error("Staff client edit requires an existing client");
      }

      const updated = await updatePublicStaffClientById(
        staff.publicToken,
        existing.id,
        toPublicStaffClientUpdateDto(values, context.groupSelections)
      );
      const refreshed = await fetchPublicStaff(staff.publicToken);

      setClient(updated);
      setStaff(refreshed);

      return { client: updated, action: "updated" as const };
    },
    [setStaff, staff]
  );

  function handleClientSaved(updated: ClientDto): void {
    setClient((currentClient) =>
      currentClient
        ? {
            ...currentClient,
            ...updated,
            clientOfferings: currentClient.clientOfferings
          }
        : currentClient
    );
    void loadClient();
  }

  async function handleArchiveClient(): Promise<void> {
    if (!staff || !client) {
      return;
    }

    setIsArchivingClient(true);
    try {
      await archivePublicStaffClient(staff.publicToken, client.id);
      setArchiveDialogOpen(false);
      setStaff(await fetchPublicStaff(staff.publicToken));
      await navigate({ to: ROUTES.staffPage, params: { staffToken: staff.publicToken } });
    } catch (error) {
      logger.error(error);
    } finally {
      setIsArchivingClient(false);
    }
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

  if (!staff || isLoadingClient) {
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
      <div className="flex h-[calc(100vh-1.5rem)] min-h-[620px] overflow-hidden">
        <div className="flex h-full flex-1 flex-col overflow-y-auto">
          <ClientProfileHeader
            client={client}
            onEdit={() => {
              setEditDialogOpen(true);
            }}
          />

          {groupLinkSections.length > 0 && (
            <section className="px-8 pb-8">
              <h2 className="text-sm font-semibold text-text-primary">
                {m.student_group_links_title()}
              </h2>
              <div className="mt-3 space-y-3">
                {groupLinkSections.map(({ group, offeringTitle }) => (
                  <div key={group.id} className="rounded-xl border border-border bg-background p-4">
                    <div>
                      <p className="text-sm font-medium text-text-primary">{group.title}</p>
                      <p className="mt-1 text-xs text-text-secondary">{offeringTitle}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {group.links.map((link) => (
                        <LinkBadge key={link} href={link} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <ClientOfferingsSection
            client={client}
            groups={groups}
            showMoreAction={false}
            linkGroups={false}
            renderPrice={renderStaffPayout}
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

          <section className="px-8 pb-8">
            <p className="text-sm font-semibold text-text-primary">{m.student_tab_public_note()}</p>
            <div className="mt-3">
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
            </div>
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
              <EntityAppointmentsPanel
                scope={{ kind: "client", clientId: client.id }}
                publicStaff={staffAppointmentContext}
              />
            </div>
          ) : (
            <div className="h-full overflow-hidden" aria-hidden="true" />
          )}
        </aside>
      </div>

      <EntityAppointmentsMobileButton
        scope={{ kind: "client", clientId: client.id }}
        publicStaff={staffAppointmentContext}
      />

      <ClientDialog
        isOpen={editDialogOpen}
        client={client}
        availableOfferings={dialogOfferings}
        groups={groups}
        requireGroupSelectionForGroupOfferings
        disableOfferingCustomization
        loadClientDetail={loadClientDetail}
        saveClient={saveClient}
        onOpenChange={setEditDialogOpen}
        onSaved={handleClientSaved}
        onArchive={() => {
          setEditDialogOpen(false);
          setArchiveDialogOpen(true);
        }}
        onClientOfferingUpdated={handleClientOfferingUpdated}
      />

      <ConfirmDialog
        open={archiveDialogOpen}
        onOpenChange={setArchiveDialogOpen}
        title={m.student_archive_confirm_title()}
        description={m.student_archive_confirm_description()}
        confirmLabel={m.common_archive()}
        isLoading={isArchivingClient}
        onConfirm={handleArchiveClient}
      />
    </>
  );
}

function buildStaffClientGroups(staff: PublicStaffDto): StaffClientGroup[] {
  return staff.offerings.flatMap((offering) =>
    offering.groups.map((group) => ({
      id: group.id,
      title: group.title,
      offeringId: group.offeringId ?? offering.id,
      staff: {
        id: staff.id,
        name: staff.name,
        avatar: staff.avatar
      },
      links: group.links,
      members: group.members
    }))
  );
}

function buildStaffOfferings(staff: PublicStaffDto) {
  return staff.offerings.filter(
    (offering) =>
      offering.isActive &&
      (offering.type === OfferingType.Individual ||
        (offering.type === OfferingType.Group &&
          offering.billingMode === OfferingBillingMode.Package))
  );
}

function normalizeOptional(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toPublicStaffClientUpdateDto(
  values: ClientFormValues,
  groupSelections: ClientDialogSaveContext["groupSelections"]
): PublicStaffClientUpdateDto {
  return {
    name: values.name.trim(),
    avatar: values.avatar,
    email: normalizeOptional(values.email),
    timeZone: values.timeZone,
    telegram: normalizeOptional(values.telegram),
    instagram: normalizeOptional(values.instagram),
    whatsapp: normalizeOptional(values.whatsapp),
    offerings: values.offerings,
    groupSelections
  };
}
