import { Link, useLocation } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar02Icon,
  Cancel01Icon,
  InboxIcon,
  InboxUnreadIcon,
  Menu01Icon,
  Settings01Icon,
  SidebarLeft01Icon,
  TranslateIcon,
  UserGroupIcon
} from "@hugeicons/core-free-icons";
import {
  OfferingBillingMode,
  OfferingType,
  getUserAppAccessState,
  type OfferingDto,
  type StaffAssignableTargetDto,
  type StaffAssignmentMember
} from "@verseup/core";
import { selectSessionUser, useSessionStore } from "~/features/session/model";
import { useTutorTimeZone } from "~/features/session";
import { AppointmentDialog } from "~/entities/appointment";
import { useClientsStore } from "~/entities/client/model/clients.store";
import { ClientDialog } from "~/entities/client/components/ClientDialog";
import { ClientGroupDialog } from "~/entities/client-group/components/ClientGroupDialog";
import { getClientOfferingIcon } from "~/entities/client-offerings";
import { fetchMyOfferings } from "~/entities/offering/service/offering.service";
import { fetchAssignableTargets } from "~/entities/staff";
import { usePaymentInboxStore } from "~/features/payment";
import { InboxPanel } from "~/widgets/inbox";
import { Icon } from "~/shared/ui/components/icon";
import { Badge } from "~/shared/ui/components/badge";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "~/shared/ui/components/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";
import { TrialSidebarCard } from "~/widgets/app-access";
import { SidebarAddPopover } from "./SidebarAddPopover";
import { SidebarFeedbackPopover } from "./SidebarFeedbackPopover";
import { SidebarUserPopover } from "./SidebarUserPopover";
import { SidebarStudentsList, type SidebarStudentsSection } from "./SidebarStudentsList";
import ROUTES from "~/shared/config/app/routes.config";
import { m } from "~/paraglide/messages";
import { Logo } from "~/shared/ui/components/logo";
import { cn } from "~/shared/lib/utils/cn";
import {
  SETUP_CHECKLIST_OPEN_CREATE_APPOINTMENT_EVENT,
  SETUP_CHECKLIST_OPEN_CREATE_CLIENT_EVENT,
  SETUP_CHECKLIST_OPEN_CREATE_GROUP_EVENT,
  type SetupChecklistOpenCreateGroupDetail
} from "~/shared/lib/setup-checklist-events";
import logger from "~/shared/lib/utils/logger";

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileInboxOpen, setMobileInboxOpen] = useState(false);
  const [inboxPopoverOpen, setInboxPopoverOpen] = useState(false);
  const [offerings, setOfferings] = useState<OfferingDto[]>([]);
  const [assignableTargets, setAssignableTargets] = useState<StaffAssignableTargetDto[]>([]);
  const [createStudentContext, setCreateStudentContext] = useState<{
    offeringId?: number;
    groupId?: number;
  } | null>(null);
  const [createGroupContext, setCreateGroupContext] = useState<{
    offeringId?: number;
  } | null>(null);
  const [createAppointmentOpen, setCreateAppointmentOpen] = useState(false);

  const timeZone = useTutorTimeZone();
  const user = useSessionStore(selectSessionUser);
  const accessToken = useSessionStore((s) => s.accessToken);
  const { clients, groups, loadClients, loadGroups } = useClientsStore();
  const { items: inboxItems, loadInbox } = usePaymentInboxStore();
  const location = useLocation();
  const inboxUnreadCount = inboxItems.filter((item) => !item.isRead).length;
  const canUseStaff = user ? getUserAppAccessState(user).hasTeamsAccess : false;

  const openInbox = useCallback(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setInboxPopoverOpen(true);
    } else {
      setMobileInboxOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!accessToken) return;
    loadClients();
    loadGroups();
    void loadInbox().catch((error) => {
      logger.error(error);
    });
    void reloadOfferings();
    if (canUseStaff) {
      void reloadAssignableTargets();
    } else {
      setAssignableTargets([]);
    }
  }, [accessToken, canUseStaff, loadClients, loadGroups, loadInbox]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (location.pathname === ROUTES.inbox) {
      openInbox();
    }
  }, [location.pathname, openInbox]);

  useEffect(() => {
    function handleOpenInbox() {
      openInbox();
    }

    window.addEventListener("verseup:open-inbox", handleOpenInbox);

    return () => {
      window.removeEventListener("verseup:open-inbox", handleOpenInbox);
    };
  }, [openInbox]);

  useEffect(() => {
    function handleOpenCreateClient() {
      setCreateStudentContext({});
    }

    function handleOpenCreateGroup(event: Event) {
      const detail = (event as CustomEvent<SetupChecklistOpenCreateGroupDetail>).detail;
      setCreateGroupContext({
        offeringId: detail?.offeringId ?? undefined
      });
    }

    function handleOpenCreateAppointment() {
      setCreateAppointmentOpen(true);
    }

    window.addEventListener(SETUP_CHECKLIST_OPEN_CREATE_CLIENT_EVENT, handleOpenCreateClient);
    window.addEventListener(SETUP_CHECKLIST_OPEN_CREATE_GROUP_EVENT, handleOpenCreateGroup);
    window.addEventListener(
      SETUP_CHECKLIST_OPEN_CREATE_APPOINTMENT_EVENT,
      handleOpenCreateAppointment
    );

    return () => {
      window.removeEventListener(SETUP_CHECKLIST_OPEN_CREATE_CLIENT_EVENT, handleOpenCreateClient);
      window.removeEventListener(SETUP_CHECKLIST_OPEN_CREATE_GROUP_EVENT, handleOpenCreateGroup);
      window.removeEventListener(
        SETUP_CHECKLIST_OPEN_CREATE_APPOINTMENT_EVENT,
        handleOpenCreateAppointment
      );
    };
  }, []);

  async function reloadOfferings() {
    try {
      setOfferings(await fetchMyOfferings());
    } catch (error) {
      console.error("Failed to load offerings", error);
    }
  }

  async function reloadAssignableTargets() {
    try {
      setAssignableTargets(await fetchAssignableTargets());
    } catch (error) {
      logger.error(error);
    }
  }

  const staffByOfferingClient = useMemo(() => {
    const map = new Map<string, StaffAssignmentMember>();

    for (const target of assignableTargets) {
      if (
        target.kind !== "clientOffering" ||
        target.offeringId === null ||
        target.assignedStaff === null
      ) {
        continue;
      }

      const clientId = target.members[0]?.id;
      if (clientId !== undefined) {
        map.set(`${target.offeringId}:${clientId}`, target.assignedStaff);
      }
    }

    return map;
  }, [assignableTargets]);

  const staffByGroupId = useMemo(() => {
    const map = new Map<number, StaffAssignmentMember>();

    for (const group of groups) {
      if (group.staff) {
        map.set(group.id, group.staff);
      }
    }

    return map;
  }, [groups]);

  const clientsByOfferingId = useMemo(() => {
    const map = new Map<number, typeof clients>();

    for (const client of clients) {
      for (const offeringId of client.offerings) {
        const bucket = map.get(offeringId) ?? [];
        bucket.push(client);
        map.set(offeringId, bucket);
      }
    }

    return map;
  }, [clients]);

  const clientsWithoutOfferings = useMemo(
    () => clients.filter((client) => client.offerings.length === 0),
    [clients]
  );
  const hasGroupOfferings = useMemo(
    () =>
      offerings.some(
        (offering) =>
          offering.type === OfferingType.Group &&
          offering.billingMode === OfferingBillingMode.Package
      ),
    [offerings]
  );

  const groupsByOfferingId = useMemo(() => {
    const map = new Map<number, typeof groups>();

    for (const group of groups) {
      if (group.offeringId === null) continue;
      const bucket = map.get(group.offeringId) ?? [];
      bucket.push(group);
      map.set(group.offeringId, bucket);
    }

    return map;
  }, [groups]);

  const studentSections = useMemo<SidebarStudentsSection[]>(() => {
    return offerings.map((offering) => {
      const isGroupOffering = offering.type === OfferingType.Group;
      const offeringGroups = groupsByOfferingId.get(offering.id) ?? [];
      const offeringClients = clientsByOfferingId.get(offering.id) ?? [];
      const groupedMemberIds = new Set(
        offeringGroups.flatMap((group) => group.members.map((member) => member.id))
      );
      const ungroupedClients = isGroupOffering
        ? offeringClients.filter((client) => !groupedMemberIds.has(client.id))
        : offeringClients;

      return {
        id: offering.id,
        title: offering.title,
        icon: getClientOfferingIcon(offering),
        isGroupOffering,
        groups: offeringGroups.map((group) => ({
          ...group,
          staff: canUseStaff ? (staffByGroupId.get(group.id) ?? null) : null
        })),
        clients: ungroupedClients.map((client) => ({
          id: client.id,
          name: client.name,
          avatar: client.avatar,
          warningTooltip: isGroupOffering ? m.sidebar_client_without_group_tooltip() : undefined,
          staff:
            !canUseStaff || isGroupOffering
              ? null
              : (staffByOfferingClient.get(`${offering.id}:${client.id}`) ?? null)
        })),
        isEmpty: offeringGroups.length === 0 && ungroupedClients.length === 0
      };
    });
  }, [
    offerings,
    groupsByOfferingId,
    clientsByOfferingId,
    staffByOfferingClient,
    staffByGroupId,
    canUseStaff
  ]);

  const studentsWithoutServices = useMemo(
    () =>
      clientsWithoutOfferings.map((client) => ({
        id: client.id,
        name: client.name,
        avatar: client.avatar
      })),
    [clientsWithoutOfferings]
  );

  function handleStudentSaved() {
    void Promise.all([loadClients(), loadGroups()]);
    if (canUseStaff) {
      void reloadAssignableTargets();
    }
  }

  function handleGroupSaved() {
    void Promise.all([loadClients(), loadGroups()]);
    if (canUseStaff) {
      void reloadAssignableTargets();
    }
  }

  function handleInboxNavigate() {
    setInboxPopoverOpen(false);
    setMobileInboxOpen(false);
    setMobileOpen(false);
  }

  function renderExpandedContent({
    showCollapseButton,
    showInboxNav
  }: {
    showCollapseButton: boolean;
    showInboxNav: boolean;
  }) {
    return (
      <>
        <div className="flex items-center justify-between px-5 py-5">
          <Link to={ROUTES.appointments.index}>
            <Logo ariaHidden className="h-5.5" />
          </Link>
          <div className="flex items-center gap-1">
            {showCollapseButton ? (
              <button
                onClick={() => setCollapsed(true)}
                className="p-1 rounded-lg corner-superellipse/1.25 hover:bg-background-secondary transition-colors text-text-secondary"
                aria-label="Collapse sidebar"
              >
                <Icon icon={SidebarLeft01Icon} size={18} />
              </button>
            ) : (
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1 rounded-lg corner-superellipse/1.25 hover:bg-background-secondary transition-colors text-text-secondary lg:hidden"
                aria-label="Close menu"
              >
                <Icon icon={Cancel01Icon} size={18} />
              </button>
            )}
          </div>
        </div>

        <nav className="px-2">
          <Link
            to={ROUTES.appointments.index}
            className="flex items-center gap-3 rounded-3xl px-3 py-2 text-base font-medium text-foreground transition-colors hover:bg-background-secondary corner-superellipse/1.25"
            activeProps={{
              className:
                "flex items-center gap-3 bg-background-secondary px-3 py-2 text-base font-medium text-foreground transition-colors corner-superellipse/1.25"
            }}
          >
            <Icon icon={Calendar02Icon} size={18} />
            <span>{m.app_sidebar_lessons()}</span>
          </Link>

          {canUseStaff && (
            <Link
              to={ROUTES.staff.index}
              className="flex items-center gap-3 rounded-3xl px-3 py-2 text-base font-medium text-foreground transition-colors hover:bg-background-secondary corner-superellipse/1.25"
              activeProps={{
                className:
                  "flex items-center gap-3 bg-background-secondary px-3 py-2 text-base font-medium text-foreground transition-colors corner-superellipse/1.25"
              }}
            >
              <Icon icon={UserGroupIcon} size={18} />
              <span>{m.app_sidebar_staff()}</span>
            </Link>
          )}

          {showInboxNav && (
            <InboxNavPopover
              open={inboxPopoverOpen}
              unreadCount={inboxUnreadCount}
              onOpenChange={setInboxPopoverOpen}
              onNavigate={handleInboxNavigate}
            />
          )}

          <Link
            to={ROUTES.vocabulary.index}
            className="flex items-center gap-3 rounded-3xl px-3 py-2 text-base font-medium text-foreground transition-colors hover:bg-background-secondary corner-superellipse/1.25"
            activeProps={{
              className:
                "flex items-center gap-3 bg-background-secondary px-3 py-2 text-base font-medium text-foreground transition-colors corner-superellipse/1.25"
            }}
          >
            <Icon icon={TranslateIcon} size={18} />
            <span>{m.app_sidebar_vocabulary()}</span>
          </Link>

          <Link
            to={ROUTES.settings.index}
            activeOptions={{ exact: false }}
            className="flex items-center gap-3 rounded-3xl px-3 py-2 text-base font-medium text-foreground transition-colors hover:bg-background-secondary corner-superellipse/1.25"
            activeProps={{
              className:
                "flex items-center gap-3 bg-background-secondary px-3 py-2 text-base font-medium text-foreground transition-colors corner-superellipse/1.25"
            }}
          >
            <Icon icon={Settings01Icon} size={18} />
            <span>{m.app_user_settings()}</span>
          </Link>

          <SidebarAddPopover
            onCreateStudent={() => setCreateStudentContext({})}
            onCreateGroup={() => setCreateGroupContext({})}
            onCreateAppointment={() => setCreateAppointmentOpen(true)}
            showCreateGroup={hasGroupOfferings}
            triggerClassName="h-fit!"
          />
        </nav>

        <SidebarStudentsList
          sections={studentSections}
          clientsWithoutServices={studentsWithoutServices}
          clientsWithoutServicesLabel={m.sidebar_clients_without_services()}
          emptyLabel={m.sidebar_no_offerings()}
          onCreateStudentForOffering={(offeringId) => setCreateStudentContext({ offeringId })}
          onCreateGroupForOffering={(offeringId) => setCreateGroupContext({ offeringId })}
          onCreateStudentInGroup={(offeringId, groupId) =>
            setCreateStudentContext({ offeringId, groupId })
          }
        />

        <div className="border-t border-sidebar-border px-3 py-3">
          <TrialSidebarCard user={user} />
          <div className="mb-2 px-2">
            <SidebarFeedbackPopover />
          </div>
          <SidebarUserPopover user={user} />
        </div>
      </>
    );
  }

  return (
    <>
      {/* Mobile/tablet floating triggers */}
      <div className="fixed bottom-5 left-5 z-30 flex items-center gap-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="flex size-12 items-center justify-center rounded-full bg-foreground text-white shadow-lg shadow-black/10 transition-opacity corner-superellipse/1.125 hover:opacity-90"
        >
          <Icon icon={Menu01Icon} size={20} />
        </button>

        <Drawer direction="bottom" open={mobileInboxOpen} onOpenChange={setMobileInboxOpen}>
          <DrawerTrigger asChild>
            <button
              type="button"
              aria-label={m.app_sidebar_inbox()}
              className="relative flex size-12 items-center justify-center rounded-full bg-foreground text-white shadow-lg shadow-black/10 transition-opacity corner-superellipse/1.125 hover:opacity-90"
            >
              <Icon icon={InboxIcon} size={20} />
              {inboxUnreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-1 h-[20px] min-w-[20px] bg-[#f05154] px-1 text-xs corner-superellipse/1.5"
                >
                  {inboxUnreadCount}
                </Badge>
              )}
            </button>
          </DrawerTrigger>
          <DrawerContent
            className="lg:hidden h-[calc(100dvh-1rem)]! max-h-[calc(100dvh-1rem)]! rounded-t-[28px] border-white/10 bg-popup-background p-0"
            aria-describedby={undefined}
          >
            <DrawerTitle className="sr-only">{m.app_sidebar_inbox()}</DrawerTitle>
            <InboxPanel className="h-full w-full p-4 pt-3" onNavigate={handleInboxNavigate} />
          </DrawerContent>
        </Drawer>
      </div>

      {/* Desktop sidebar - collapsed */}
      {collapsed && (
        <aside className="hidden lg:flex w-16 min-w-16 h-screen flex-col items-center bg-white border-r border-sidebar-border py-4 gap-3">
          <button
            onClick={() => setCollapsed(false)}
            className="p-2 rounded-lg corner-superellipse/1.25 hover:bg-background-secondary transition-colors text-text-secondary"
          >
            <Icon icon={SidebarLeft01Icon} size={20} />
          </button>

          <Link to={ROUTES.appointments.index}>
            <Logo icon ariaHidden />
          </Link>

          <nav className="flex flex-col items-center gap-1 mt-2">
            <Link
              to={ROUTES.appointments.index}
              className="p-2.5 rounded-lg corner-superellipse/1.25 text-foreground hover:bg-background-secondary transition-colors"
              activeProps={{
                className:
                  "p-2.5 rounded-lg corner-superellipse/1.25 text-foreground bg-background-secondary transition-colors"
              }}
            >
              <Icon icon={Calendar02Icon} size={20} />
            </Link>

            {canUseStaff && (
              <Link
                to={ROUTES.staff.index}
                className="p-2.5 rounded-lg corner-superellipse/1.25 text-foreground hover:bg-background-secondary transition-colors"
                activeProps={{
                  className:
                    "p-2.5 rounded-lg corner-superellipse/1.25 text-foreground bg-background-secondary transition-colors"
                }}
              >
                <Icon icon={UserGroupIcon} size={20} />
              </Link>
            )}

            <InboxNavPopover
              collapsed
              open={inboxPopoverOpen}
              unreadCount={inboxUnreadCount}
              onOpenChange={setInboxPopoverOpen}
              onNavigate={handleInboxNavigate}
            />

            <Link
              to={ROUTES.settings.index}
              activeOptions={{ exact: false }}
              aria-label={m.app_user_settings()}
              className="p-2.5 rounded-lg corner-superellipse/1.25 text-foreground hover:bg-background-secondary transition-colors"
              activeProps={{
                className:
                  "p-2.5 rounded-lg corner-superellipse/1.25 text-foreground bg-background-secondary transition-colors"
              }}
            >
              <Icon icon={Settings01Icon} size={20} />
            </Link>
          </nav>

          <div className="mt-auto flex flex-col items-center gap-2">
            <SidebarFeedbackPopover collapsed />
          </div>
        </aside>
      )}

      {/* Desktop sidebar - expanded */}
      {!collapsed && (
        <aside className="hidden lg:flex w-[236px] min-w-[236px] h-screen flex-col bg-white border-r border-sidebar-border">
          {renderExpandedContent({ showCollapseButton: true, showInboxNav: true })}
        </aside>
      )}

      {/* Mobile drawer */}
      <Drawer direction="left" open={mobileOpen} onOpenChange={setMobileOpen}>
        <DrawerContent
          className="lg:hidden h-full w-[280px] max-w-[85vw] bg-white p-0 sm:max-w-[280px]! flex flex-col border-r border-sidebar-border"
          aria-describedby={undefined}
        >
          <DrawerTitle className="sr-only">Navigation</DrawerTitle>
          {renderExpandedContent({ showCollapseButton: false, showInboxNav: false })}
        </DrawerContent>
      </Drawer>

      <ClientDialog
        isOpen={createStudentContext !== null}
        client={null}
        initialOfferingId={createStudentContext?.offeringId ?? null}
        initialGroupId={createStudentContext?.groupId ?? null}
        onOpenChange={(open) => {
          if (!open) setCreateStudentContext(null);
        }}
        onSaved={handleStudentSaved}
      />

      <ClientGroupDialog
        isOpen={createGroupContext !== null}
        group={null}
        allClients={clients}
        allGroups={groups}
        initialOfferingId={createGroupContext?.offeringId ?? null}
        onOpenChange={(open) => {
          if (!open) setCreateGroupContext(null);
        }}
        onSaved={handleGroupSaved}
      />

      <AppointmentDialog
        open={createAppointmentOpen}
        timeZone={timeZone}
        onOpenChange={setCreateAppointmentOpen}
        onSaved={() => setCreateAppointmentOpen(false)}
      />
    </>
  );
}

function InboxNavPopover({
  collapsed = false,
  open,
  unreadCount,
  onOpenChange,
  onNavigate
}: {
  collapsed?: boolean;
  open: boolean;
  unreadCount: number;
  onOpenChange: (open: boolean) => void;
  onNavigate: () => void;
}) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={m.app_sidebar_inbox()}
          className={cn(
            collapsed
              ? "relative rounded-lg p-2.5 text-foreground transition-colors corner-superellipse/1.25 hover:bg-background-secondary cursor-pointer"
              : "flex w-full items-center gap-3 rounded-3xl px-3 py-2 text-base font-medium text-foreground transition-colors corner-superellipse/1.25 hover:bg-background-secondary cursor-pointer",
            open && "bg-background-secondary"
          )}
        >
          <Icon icon={unreadCount > 0 ? InboxUnreadIcon : InboxIcon} size={collapsed ? 20 : 18} />
          {!collapsed && <span className="flex-1 text-left">{m.app_sidebar_inbox()}</span>}
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className={cn(
                "bg-[#f05154] corner-superellipse/1.5",
                collapsed
                  ? "absolute -top-1 -right-1 h-[18px] min-w-[18px] px-1 text-xs"
                  : "h-[23px] min-w-[23px] px-1.5 text-sm"
              )}
            >
              {unreadCount}
            </Badge>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="start"
        sideOffset={collapsed ? 26 : 20}
        collisionPadding={16}
        className="w-auto rounded-[34px] border border-white/10 bg-popup-background p-0 shadow-[0_24px_80px_rgba(0,0,0,0.18)]"
      >
        <InboxPanel onNavigate={onNavigate} />
      </PopoverContent>
    </Popover>
  );
}
