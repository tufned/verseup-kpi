import type {
  AppointmentCancelDto,
  AppointmentDto,
  AppointmentMutationScope,
  PublicStaffDto,
  AppointmentRescheduleDto
} from "@verseup/core";
import { Add01Icon } from "@hugeicons/core-free-icons";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AppointmentCard,
  AppointmentDialog,
  buildSubject,
  groupAppointmentsByZonedDay,
  cancelAppointment,
  completeAppointment,
  deleteAppointment,
  fetchAppointmentsByClient,
  fetchAppointmentsByGroup,
  rescheduleAppointment,
  uncancelAppointment,
  uncompleteAppointment,
  undoAppointmentCharge
} from "~/entities/appointment";
import {
  cancelPublicStaffAppointment,
  completePublicStaffAppointment,
  createPublicStaffAppointment,
  createPublicStaffRecurringAppointment,
  deletePublicStaffAppointment,
  fetchPublicStaffAppointmentCreateContext,
  fetchPublicStaffAppointments,
  fetchPublicStaffClientOfferings,
  reschedulePublicStaffAppointment,
  uncancelPublicStaffAppointment,
  uncompletePublicStaffAppointment,
  undoPublicStaffAppointmentCharge
} from "~/entities/staff";
import { useTutorTimeZone } from "~/features/session";
import { useSessionStore } from "~/features/session/model";
import { m } from "~/paraglide/messages";
import { formatZonedDate } from "~/shared/lib/time-zone";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Loader } from "~/shared/ui/components/loader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/shared/ui/components/tabs";

interface EntityAppointmentsPanelProps {
  scope?: { kind: "client"; clientId: number } | { kind: "group"; groupId: number };
  publicStaff?: {
    staff: PublicStaffDto;
    staffToken: string;
  };
}

type Tab = "past" | "upcoming";

function splitAppointments(appointments: AppointmentDto[], now: Date) {
  const past: AppointmentDto[] = [];
  const upcoming: AppointmentDto[] = [];

  for (const appointment of appointments) {
    if (new Date(appointment.endsAt).getTime() < now.getTime()) {
      past.push(appointment);
    } else {
      upcoming.push(appointment);
    }
  }

  past.sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
  upcoming.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  return { past, upcoming };
}

function groupByDay(
  appointments: AppointmentDto[],
  timeZone: string
): { dateKey: string; date: Date; items: AppointmentDto[] }[] {
  return Array.from(groupAppointmentsByZonedDay(appointments, timeZone).entries()).map(
    ([dateKey, items]) => ({
      dateKey,
      date: new Date(items[0].startsAt),
      items
    })
  );
}

export function EntityAppointmentsPanel(props: EntityAppointmentsPanelProps) {
  return <EntityAppointmentsPanelContent {...props} />;
}

function EntityAppointmentsPanelContent({ scope, publicStaff }: EntityAppointmentsPanelProps) {
  const navigate = useNavigate();
  const sessionCancellationPolicyHours = useSessionStore(
    (state) => state.user?.cancellationPolicyHours ?? null
  );
  const tutorTimeZone = useTutorTimeZone();
  const cancellationPolicyHours = publicStaff
    ? publicStaff.staff.owner.cancellationPolicyHours
    : sessionCancellationPolicyHours;
  const timeZone = publicStaff ? publicStaff.staff.timeZone : tutorTimeZone;

  const [appointments, setAppointments] = useState<AppointmentDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("upcoming");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const scopeKey =
    scope === undefined
      ? "all"
      : scope.kind === "client"
        ? `client:${scope.clientId}`
        : `group:${scope.groupId}`;
  const scopeId =
    scope === undefined ? 0 : scope.kind === "client" ? scope.clientId : scope.groupId;

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = publicStaff
        ? filterPublicStaffAppointments(
            await fetchPublicStaffAppointments(publicStaff.staffToken),
            scope
          )
        : scope?.kind === "client"
          ? await fetchAppointmentsByClient(scope.clientId)
          : scope?.kind === "group"
            ? await fetchAppointmentsByGroup(scope.groupId)
            : [];
      setAppointments(data);
      setNow(new Date());
    } catch {
      setAppointments([]);
    } finally {
      setIsLoading(false);
    }
  }, [publicStaff?.staffToken, scope?.kind, scopeId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void load();
  }, [load]);

  const { past, upcoming } = useMemo(
    () => splitAppointments(appointments, now),
    [appointments, now]
  );

  const upcomingGroups = useMemo(() => groupByDay(upcoming, timeZone), [timeZone, upcoming]);
  const pastGroups = useMemo(() => groupByDay(past, timeZone), [past, timeZone]);

  const replaceAppointment = useCallback((updated: AppointmentDto) => {
    setAppointments((current) => {
      const exists = current.some((appointment) => appointment.id === updated.id);
      return exists
        ? current.map((appointment) => (appointment.id === updated.id ? updated : appointment))
        : [...current, updated];
    });
  }, []);

  const removeAppointment = useCallback((id: number) => {
    setAppointments((current) => current.filter((appointment) => appointment.id !== id));
  }, []);

  const handleCancel = useCallback(
    async (id: number, payload?: AppointmentCancelDto) => {
      if (publicStaff) {
        const updated = await cancelPublicStaffAppointment(publicStaff.staffToken, id, payload);
        replaceAppointment(updated);
        if (payload?.scope === "thisAndFollowing") {
          await load();
        }
        toast.success(m.appointment_cancelled());
        return;
      }

      const updated = await cancelAppointment(id, payload);
      replaceAppointment(updated);
      if (payload?.scope === "thisAndFollowing") {
        await load();
      }
      toast.success(m.appointment_cancelled());
    },
    [load, publicStaff, replaceAppointment]
  );

  const handleUncancel = useCallback(
    async (id: number) => {
      const updated = publicStaff
        ? await uncancelPublicStaffAppointment(publicStaff.staffToken, id)
        : await uncancelAppointment(id);
      replaceAppointment(updated);
      toast.success(m.appointment_uncancelled());
    },
    [publicStaff, replaceAppointment]
  );

  const handleComplete = useCallback(
    async (id: number) => {
      const updated = publicStaff
        ? await completePublicStaffAppointment(publicStaff.staffToken, id)
        : await completeAppointment(id);
      replaceAppointment(updated);
      toast.success(m.appointment_completed());
    },
    [publicStaff, replaceAppointment]
  );

  const handleUncomplete = useCallback(
    async (id: number) => {
      const updated = publicStaff
        ? await uncompletePublicStaffAppointment(publicStaff.staffToken, id)
        : await uncompleteAppointment(id);
      replaceAppointment(updated);
      toast.success(m.appointment_uncompleted());
    },
    [publicStaff, replaceAppointment]
  );

  const handleReschedule = useCallback(
    async (id: number, payload: AppointmentRescheduleDto) => {
      const result = publicStaff
        ? await reschedulePublicStaffAppointment(publicStaff.staffToken, id, payload)
        : await rescheduleAppointment(id, payload);
      replaceAppointment(result.appointment);
      if (result.replacementAppointment) {
        replaceAppointment(result.replacementAppointment);
      }
      if (payload.scope === "thisAndFollowing") {
        await load();
      }
      toast.success(m.appointment_rescheduled());
    },
    [load, publicStaff, replaceAppointment]
  );

  const handleUndoCharge = useCallback(
    async (id: number) => {
      const result = publicStaff
        ? await undoPublicStaffAppointmentCharge(publicStaff.staffToken, id)
        : await undoAppointmentCharge(id);
      if (result.appointment) {
        replaceAppointment(result.appointment);
      } else {
        removeAppointment(id);
      }
      toast.success(m.appointment_charge_undone());
    },
    [publicStaff, removeAppointment, replaceAppointment]
  );

  const handleDelete = useCallback(
    async (id: number, scope?: AppointmentMutationScope) => {
      if (publicStaff) {
        await deletePublicStaffAppointment(publicStaff.staffToken, id, scope);
      } else {
        await deleteAppointment(id, scope);
      }
      removeAppointment(id);
      if (scope === "thisAndFollowing") {
        await load();
      }
      toast.success(m.appointment_deleted());
    },
    [load, publicStaff, removeAppointment]
  );

  const handleAppointmentClick = useCallback(
    (id: number) => {
      void navigate({
        to: ".",
        search: (previous: Record<string, unknown> | undefined) => ({
          ...(previous ?? {}),
          appointment: id
        })
      });
    },
    [navigate]
  );

  const defaultSubject =
    scope?.kind === "client"
      ? buildSubject("client", scope.clientId)
      : scope?.kind === "group"
        ? buildSubject("group", scope.groupId)
        : undefined;

  function handleCreated(appointment: AppointmentDto) {
    replaceAppointment(appointment);
  }

  function renderGroups(
    groups: { dateKey: string; date: Date; items: AppointmentDto[] }[],
    emptyText: string
  ) {
    if (groups.length === 0) {
      return <p className="py-8 text-center text-sm text-text-secondary">{emptyText}</p>;
    }

    return (
      <div className="flex flex-col gap-4">
        {groups.map((group) => (
          <div key={group.dateKey} className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              {formatZonedDate(group.date, timeZone)}
            </p>
            {group.items.map((appointment) => (
              <AppointmentCard
                key={appointment.id}
                appointment={appointment}
                cancellationPolicyHours={cancellationPolicyHours}
                timeZone={timeZone}
                onCancel={handleCancel}
                onUncancel={handleUncancel}
                onComplete={handleComplete}
                onUncomplete={handleUncomplete}
                onReschedule={handleReschedule}
                onUndoCharge={handleUndoCharge}
                onDelete={handleDelete}
                onClick={handleAppointmentClick}
                displayMode={publicStaff ? "publicStaff" : "default"}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="flex h-full flex-col">
        <div className="mt-4 flex w-full items-center justify-between gap-3 lg:mt-0">
          <h2 className="text-sm font-semibold text-text-primary">
            {m.entity_appointments_title()}
          </h2>
          <Button
            variant="default"
            type="button"
            size="sm"
            onClick={() => setCreateDialogOpen(true)}
            key={scopeKey}
          >
            <Icon icon={Add01Icon} />
            {m.appointment_new()}
          </Button>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as Tab)}
          className="mt-3 flex-1 gap-0"
        >
          <TabsList>
            <TabsTrigger value="past">{m.appointment_tab_past()}</TabsTrigger>
            <TabsTrigger value="upcoming">{m.appointment_tab_upcoming()}</TabsTrigger>
          </TabsList>

          {isLoading ? (
            <div className="flex flex-1 items-center justify-center py-8">
              <Loader />
            </div>
          ) : (
            <>
              <TabsContent value="past" className="mt-0">
                {renderGroups(pastGroups, m.entity_appointments_past_empty())}
              </TabsContent>
              <TabsContent value="upcoming" className="mt-0">
                {renderGroups(upcomingGroups, m.entity_appointments_upcoming_empty())}
              </TabsContent>
            </>
          )}
        </Tabs>
      </div>

      <AppointmentDialog
        open={createDialogOpen}
        defaultSubject={defaultSubject}
        timeZone={timeZone}
        loadCreateContext={
          publicStaff
            ? () => fetchPublicStaffAppointmentCreateContext(publicStaff.staffToken)
            : undefined
        }
        loadClientOfferings={
          publicStaff
            ? (clientId) => fetchPublicStaffClientOfferings(publicStaff.staffToken, clientId)
            : undefined
        }
        loadAppointments={
          publicStaff ? () => fetchPublicStaffAppointments(publicStaff.staffToken) : undefined
        }
        createAppointmentOverride={
          publicStaff
            ? (payload) => createPublicStaffAppointment(publicStaff.staffToken, payload)
            : undefined
        }
        createRecurringAppointmentOverride={
          publicStaff
            ? (payload) => createPublicStaffRecurringAppointment(publicStaff.staffToken, payload)
            : undefined
        }
        onOpenChange={setCreateDialogOpen}
        onSaved={handleCreated}
      />
    </>
  );
}

function filterPublicStaffAppointments(
  appointments: AppointmentDto[],
  scope: EntityAppointmentsPanelProps["scope"]
): AppointmentDto[] {
  if (scope === undefined) {
    return appointments;
  }

  if (scope.kind === "client") {
    return appointments.filter((appointment) =>
      appointment.participants.some((participant) => participant.client.id === scope.clientId)
    );
  }

  return appointments.filter((appointment) => appointment.group?.id === scope.groupId);
}
