import {
  Calendar02Icon,
  Cancel01Icon,
  Menu01Icon,
  Payment02Icon,
  Settings01Icon,
  UserGroupIcon,
  UserIcon
} from "@hugeicons/core-free-icons";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  OfferingBillingMode,
  OfferingType,
  type AppointmentDto,
  type ClientDto,
  type ClientGroupWithMembersDto,
  type PublicStaffDto
} from "@verseup/core";
import { AppointmentDialog } from "~/entities/appointment";
import { useMemo, useState } from "react";
import { ClientDialog, type ClientFormValues } from "~/entities/client";
import {
  ClientGroupDialog,
  type ClientGroupFormValues,
  type SavedClientGroupResult
} from "~/entities/client-group";
import {
  createPublicStaffAppointment,
  createPublicStaffRecurringAppointment,
  createPublicStaffClient,
  createPublicStaffGroup,
  fetchPublicStaff,
  fetchPublicStaffAppointmentCreateContext,
  fetchPublicStaffAppointments,
  fetchPublicStaffClientOfferings,
  StaffAvatar,
  usePublicStaffStore
} from "~/entities/staff";
import { SidebarAddPopover } from "~/widgets/sidebar/components/SidebarAddPopover";
import {
  SidebarStudentsList,
  type SidebarStudentsSection
} from "~/widgets/sidebar/components/SidebarStudentsList";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import logger from "~/shared/lib/utils/logger";
import { Icon } from "~/shared/ui/components/icon";
import { Logo } from "~/shared/ui/components/logo";
import { Drawer, DrawerContent, DrawerTitle } from "~/shared/ui/components/drawer";
import { STAFF_APPOINTMENT_SAVED_EVENT } from "../lib/staff-appointment-events";
import { StaffInboxNavPopover } from "./StaffPortalInbox";
import { SidebarFeedbackPopover } from "~/widgets/sidebar";

interface StaffPortalSidebarProps {
  staff: PublicStaffDto;
  staffToken: string;
}

export function StaffPortalSidebar({ staff, staffToken }: StaffPortalSidebarProps) {
  const navigate = useNavigate();
  const setStaff = usePublicStaffStore((state) => state.setStaff);
  const [isAddClientOpen, setIsAddClientOpen] = useState(false);
  const [isAddGroupOpen, setIsAddGroupOpen] = useState(false);
  const [isAddAppointmentOpen, setIsAddAppointmentOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const closeMobileNav = () => setIsMobileNavOpen(false);
  const individualOfferings = useMemo(
    () =>
      staff.offerings.filter(
        (offering) => offering.isActive && offering.type === OfferingType.Individual
      ),
    [staff.offerings]
  );
  const groupOfferings = useMemo(
    () =>
      staff.offerings.filter(
        (offering) =>
          offering.isActive &&
          offering.type === OfferingType.Group &&
          offering.billingMode === OfferingBillingMode.Package
      ),
    [staff.offerings]
  );
  const staffClients = useMemo(() => buildStaffClientOptions(staff), [staff]);
  const staffGroups = useMemo(() => buildStaffGroupOptions(staff), [staff]);

  const studentSections = useMemo<SidebarStudentsSection[]>(
    () =>
      staff.offerings.map((offering) => {
        const isGroupOffering = offering.type === OfferingType.Group;

        return {
          id: offering.id,
          title: offering.title,
          icon: isGroupOffering ? UserGroupIcon : UserIcon,
          isGroupOffering,
          groups: offering.groups.map((group) => ({
            id: group.id,
            title: group.title,
            offeringId: offering.id,
            members: group.members
          })),
          clients: offering.clients,
          isEmpty: offering.groups.length === 0 && offering.clients.length === 0
        };
      }),
    [staff.offerings]
  );

  async function saveStaffClient(values: ClientFormValues) {
    const offeringId = values.offerings[0];

    if (!offeringId) {
      throw new Error("Staff client creation requires a service");
    }

    const created = await createPublicStaffClient(staffToken, {
      name: values.name.trim(),
      avatar: values.avatar,
      email: normalizeOptional(values.email),
      offeringId
    });
    const refreshed = await fetchPublicStaff(staffToken);
    setStaff(refreshed);

    return { client: created, action: "created" as const };
  }

  async function saveStaffGroup(
    values: ClientGroupFormValues,
    _existing: ClientGroupWithMembersDto | null,
    selectedClientIds: ReadonlySet<number>
  ): Promise<SavedClientGroupResult> {
    if (values.offeringId === null) {
      throw new Error("Staff group creation requires a service");
    }

    const created = await createPublicStaffGroup(staffToken, {
      title: values.title.trim(),
      offeringId: values.offeringId,
      links: normalizeLinks(values.links),
      memberIds: [...selectedClientIds]
    });
    const refreshed = await fetchPublicStaff(staffToken);
    setStaff(refreshed);

    return { group: created, action: "created" };
  }

  function handleClientSaved(client: ClientDto): void {
    logger.success(m.staff_portal_add_client_created());
    void navigate({
      to: ROUTES.staffClient,
      params: { staffToken, clientId: String(client.id) }
    });
  }

  function handleGroupSaved(group: ClientGroupWithMembersDto): void {
    void navigate({
      to: ROUTES.staffGroup,
      params: { staffToken, groupId: String(group.id) }
    });
  }

  function handleAppointmentSaved(appointment: AppointmentDto): void {
    setIsAddAppointmentOpen(false);

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(STAFF_APPOINTMENT_SAVED_EVENT, {
          detail: appointment
        })
      );
    }
  }

  const navBody = (isMobile: boolean) => (
    <>
      <div className="flex items-center justify-between px-5 py-5">
        <Logo ariaHidden className="h-5.5" />
        {isMobile && (
          <button
            type="button"
            onClick={closeMobileNav}
            aria-label="Close menu"
            className="p-1 rounded-lg text-text-secondary transition-colors corner-superellipse/1.25 hover:bg-background-secondary lg:hidden"
          >
            <Icon icon={Cancel01Icon} size={18} />
          </button>
        )}
      </div>

      <nav className="space-y-0.5 px-2">
        <Link
          to={ROUTES.staffPage}
          params={{ staffToken }}
          activeOptions={{ exact: true }}
          onClick={isMobile ? closeMobileNav : undefined}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-base font-medium text-foreground transition-colors corner-superellipse/1.25 hover:bg-background-secondary"
          activeProps={{
            className:
              "flex items-center gap-3 rounded-xl bg-background-secondary px-3 py-2 text-base font-medium text-foreground transition-colors corner-superellipse/1.25"
          }}
        >
          <Icon icon={Calendar02Icon} size={18} />
          <span>{m.staff_portal_nav_appointments()}</span>
        </Link>

        <Link
          to={ROUTES.staffPayroll}
          params={{ staffToken }}
          onClick={isMobile ? closeMobileNav : undefined}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-base font-medium text-foreground transition-colors corner-superellipse/1.25 hover:bg-background-secondary"
          activeProps={{
            className:
              "flex items-center gap-3 rounded-xl bg-background-secondary px-3 py-2 text-base font-medium text-foreground transition-colors corner-superellipse/1.25"
          }}
        >
          <Icon icon={Payment02Icon} size={18} />
          <span>{m.staff_portal_nav_payroll()}</span>
        </Link>

        <StaffInboxNavPopover staffToken={staffToken} timeZone={staff.timeZone} />

        <SidebarAddPopover
          onCreateStudent={() => {
            closeMobileNav();
            setIsAddClientOpen(true);
          }}
          onCreateGroup={() => {
            closeMobileNav();
            setIsAddGroupOpen(true);
          }}
          onCreateAppointment={() => {
            closeMobileNav();
            setIsAddAppointmentOpen(true);
          }}
          createGroupDisabled={groupOfferings.length === 0}
          triggerClassName="h-fit!"
        />
      </nav>

      <SidebarStudentsList
        readOnly
        sections={studentSections}
        clientsWithoutServices={[]}
        clientsWithoutServicesLabel=""
        emptyLabel={m.staff_portal_clients_empty()}
        getClientLink={(client) => ({
          to: ROUTES.staffClient,
          params: {
            staffToken,
            clientId: String(client.id)
          }
        })}
        getGroupLink={(group) => ({
          to: ROUTES.staffGroup,
          params: {
            staffToken,
            groupId: String(group.id)
          }
        })}
      />

      <div className="border-t border-sidebar-border px-3 py-3">
        <SidebarFeedbackPopover />

        <div className="flex items-center gap-3 rounded-lg p-1 mt-1">
          <StaffAvatar avatar={staff.avatar} name={staff.name} className="size-9 bg-white" />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-foreground">{staff.name}</p>
            <p className="truncate text-sm font-semibold text-text-tertiary">
              {staff.owner.displayName}
            </p>
          </div>
          <Link
            to={ROUTES.staffSettings}
            params={{ staffToken }}
            aria-label={m.staff_portal_nav_settings()}
            onClick={isMobile ? closeMobileNav : undefined}
            className="ml-auto flex size-9 shrink-0 items-center justify-center rounded-xl text-text-secondary transition-colors corner-superellipse/1.25 hover:bg-background-secondary hover:text-foreground"
            activeProps={{
              className:
                "ml-auto flex size-9 shrink-0 items-center justify-center rounded-xl bg-background-secondary text-foreground transition-colors corner-superellipse/1.25"
            }}
          >
            <Icon icon={Settings01Icon} size={18} />
          </Link>
        </div>
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden sticky left-0 top-0 h-screen w-[236px] min-w-[236px] flex-col border-r border-sidebar-border bg-white lg:flex">
        {navBody(false)}
      </aside>

      <div className="fixed bottom-5 left-5 z-30 flex items-center gap-3 lg:hidden">
        <button
          type="button"
          onClick={() => setIsMobileNavOpen(true)}
          aria-label="Open menu"
          className="flex size-12 items-center justify-center rounded-full bg-foreground text-white shadow-lg shadow-black/10 transition-opacity corner-superellipse/1.125 hover:opacity-90"
        >
          <Icon icon={Menu01Icon} size={20} />
        </button>
      </div>

      <Drawer direction="left" open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
        <DrawerContent
          className="lg:hidden flex h-full w-[280px] max-w-[85vw] flex-col overflow-y-auto border-r border-sidebar-border bg-white p-0 sm:max-w-[280px]!"
          aria-describedby={undefined}
        >
          <DrawerTitle className="sr-only">{m.staff_portal_nav_appointments()}</DrawerTitle>
          {navBody(true)}
        </DrawerContent>
      </Drawer>

      <ClientDialog
        isOpen={isAddClientOpen}
        client={null}
        initialOfferingId={individualOfferings.length === 1 ? individualOfferings[0].id : null}
        availableOfferings={individualOfferings}
        groups={[]}
        maxOfferings={1}
        saveClient={saveStaffClient}
        onOpenChange={setIsAddClientOpen}
        onSaved={handleClientSaved}
      />

      <ClientGroupDialog
        isOpen={isAddGroupOpen}
        group={null}
        allClients={staffClients}
        allGroups={staffGroups}
        initialOfferingId={groupOfferings.length === 1 ? groupOfferings[0].id : null}
        availableOfferings={groupOfferings}
        saveGroup={saveStaffGroup}
        onOpenChange={setIsAddGroupOpen}
        onSaved={handleGroupSaved}
      />

      <AppointmentDialog
        open={isAddAppointmentOpen}
        timeZone={staff.timeZone}
        loadCreateContext={() => fetchPublicStaffAppointmentCreateContext(staffToken)}
        loadClientOfferings={(targetClientId) =>
          fetchPublicStaffClientOfferings(staffToken, targetClientId)
        }
        loadAppointments={() => fetchPublicStaffAppointments(staffToken)}
        createAppointmentOverride={(payload) => createPublicStaffAppointment(staffToken, payload)}
        createRecurringAppointmentOverride={(payload) =>
          createPublicStaffRecurringAppointment(staffToken, payload)
        }
        onOpenChange={setIsAddAppointmentOpen}
        onSaved={handleAppointmentSaved}
      />
    </>
  );
}

function normalizeOptional(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeLinks(links: ClientGroupFormValues["links"]): string[] {
  return [...new Set(links.map((link) => link.url.trim()).filter(Boolean))];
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
