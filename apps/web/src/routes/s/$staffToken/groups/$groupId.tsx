import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import {
  OfferingBillingMode,
  OfferingType,
  type ClientGroupWithMembersDto,
  type PublicStaffDto
} from "@verseup/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClientGroupDialog,
  type ClientGroupFormValues,
  type SavedClientGroupResult
} from "~/entities/client-group";
import {
  fetchPublicStaff,
  fetchPublicStaffGroupById,
  updatePublicStaffGroupById,
  usePublicStaffStore
} from "~/entities/staff";
import { PrivateNotePanel, useAutosaveNote } from "~/features/note-editor";
import { m } from "~/paraglide/messages";
import { Loader } from "~/shared/ui/components/loader";
import { Logo } from "~/shared/ui/components/logo";
import { ClientGroupProfileHeader } from "~/widgets/client-group-profile-header";
import {
  EntityAppointmentsMobileButton,
  EntityAppointmentsPanel
} from "~/widgets/entity-appointments";

const staffRouteApi = getRouteApi("/s/$staffToken");

export const Route = createFileRoute("/s/$staffToken/groups/$groupId")({
  component: StaffPublicGroupPage
});

function StaffPublicGroupPage() {
  const loaderData = staffRouteApi.useLoaderData();
  const { groupId } = Route.useParams();
  const storeStaff = usePublicStaffStore((state) => state.staff);
  const setStaff = usePublicStaffStore((state) => state.setStaff);
  const staff =
    storeStaff?.publicToken === loaderData?.access?.staff?.publicToken ? storeStaff : null;
  const parsedGroupId = Number(groupId);

  const [group, setGroup] = useState<ClientGroupWithMembersDto | null>(null);
  const [isLoadingGroup, setIsLoadingGroup] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const isValidGroupId = Number.isInteger(parsedGroupId) && parsedGroupId > 0;

  const staffAppointmentContext = useMemo(
    () => (staff ? { staff, staffToken: staff.publicToken } : undefined),
    [staff]
  );
  const groupOfferings = useMemo(() => (staff ? buildStaffGroupOfferings(staff) : []), [staff]);
  const staffClients = useMemo(() => (staff ? buildStaffClientOptions(staff) : []), [staff]);
  const staffGroups = useMemo(() => (staff ? buildStaffGroupOptions(staff) : []), [staff]);

  const loadGroup = useCallback(async () => {
    if (!staff || !isValidGroupId) {
      setGroup(null);
      setIsLoadingGroup(false);
      return;
    }

    setIsLoadingGroup(true);

    try {
      const response = await fetchPublicStaffGroupById(staff.publicToken, parsedGroupId);
      setGroup(response);
    } catch {
      setGroup(null);
    } finally {
      setIsLoadingGroup(false);
    }
  }, [isValidGroupId, parsedGroupId, staff]);

  useEffect(() => {
    void loadGroup();
  }, [loadGroup]);

  const saveNote = useCallback(
    async (value: string) => {
      if (!group || !staff) return;

      const updated = await updatePublicStaffGroupById(staff.publicToken, group.id, {
        note: value || null
      });
      setGroup(updated);
    },
    [group, staff]
  );

  const saveGroup = useCallback(
    async (
      values: ClientGroupFormValues,
      existing: ClientGroupWithMembersDto | null,
      selectedClientIds: ReadonlySet<number>
    ): Promise<SavedClientGroupResult> => {
      if (!staff || !existing || values.offeringId === null) {
        throw new Error("Staff group edit requires an existing group");
      }

      const updated = await updatePublicStaffGroupById(staff.publicToken, existing.id, {
        title: values.title.trim(),
        offeringId: values.offeringId,
        links: normalizeLinks(values.links),
        memberIds: [...selectedClientIds]
      });
      const refreshed = await fetchPublicStaff(staff.publicToken);

      setGroup(updated);
      setStaff(refreshed);

      return { group: updated, action: "updated" };
    },
    [setStaff, staff]
  );

  const { note, isSavingNote, handleNoteChange } = useAutosaveNote({
    initialValue: group?.note ?? "",
    resetKey: parsedGroupId,
    onSave: saveNote
  });

  if (!staff || isLoadingGroup) {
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
      <div className="flex h-[calc(100vh-1.5rem)] min-h-[620px] overflow-hidden">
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
          <EntityAppointmentsPanel
            scope={{ kind: "group", groupId: group.id }}
            publicStaff={staffAppointmentContext}
          />
        </aside>
      </div>

      <EntityAppointmentsMobileButton
        scope={{ kind: "group", groupId: group.id }}
        publicStaff={staffAppointmentContext}
      />

      <ClientGroupDialog
        isOpen={editDialogOpen}
        group={group}
        allClients={staffClients}
        allGroups={staffGroups}
        availableOfferings={groupOfferings}
        saveGroup={saveGroup}
        onOpenChange={setEditDialogOpen}
        onSaved={(updated) => setGroup(updated)}
      />
    </>
  );
}

function buildStaffGroupOfferings(staff: PublicStaffDto) {
  return staff.offerings.filter(
    (offering) =>
      offering.isActive &&
      offering.type === OfferingType.Group &&
      offering.billingMode === OfferingBillingMode.Package
  );
}

function buildStaffClientOptions(staff: PublicStaffDto) {
  const clientsById = new Map<number, { id: number; name: string; avatar: string | null }>();

  for (const offering of staff.offerings) {
    for (const client of offering.clients) {
      clientsById.set(client.id, client);
    }

    for (const group of offering.groups) {
      for (const member of group.members) {
        clientsById.set(member.id, member);
      }
    }
  }

  return [...clientsById.values()].sort((first, second) => first.name.localeCompare(second.name));
}

function buildStaffGroupOptions(staff: PublicStaffDto) {
  return staff.offerings.flatMap((offering) =>
    offering.groups.map((group) => ({
      id: group.id,
      offeringId: group.offeringId ?? offering.id,
      members: group.members
    }))
  );
}

function normalizeLinks(links: ClientGroupFormValues["links"]): string[] {
  return [...new Set(links.map((link) => link.url.trim()).filter(Boolean))];
}
