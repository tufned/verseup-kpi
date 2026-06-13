import {
  OfferingBillingMode,
  type AppointmentAvailabilityBlockDto,
  type AppointmentCancelDto,
  type AppointmentDto,
  type AppointmentMutationScope,
  type AppointmentRescheduleDto,
  type PublicStaffDto,
  type WorkingHourOverrideDto
} from "@verseup/core";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  cancelPublicStaffAppointment,
  completePublicStaffAppointment,
  deletePublicStaffAppointment,
  fetchPublicStaffAppointments,
  fetchPublicStaffCreateAvailability,
  reschedulePublicStaffAppointment,
  uncancelPublicStaffAppointment,
  uncompletePublicStaffAppointment,
  undoPublicStaffAppointmentCharge,
  updatePublicStaffByToken,
  usePublicStaffStore
} from "~/entities/staff";
import { m } from "~/paraglide/messages";
import {
  addZonedDays,
  getZonedWeekDays,
  getZonedWeekStart,
  startOfZonedDay
} from "~/shared/lib/time-zone";
import logger from "~/shared/lib/utils/logger";
import {
  filterAppointmentsByInactiveVisibility,
  isAppointmentWithinRange
} from "~/widgets/appointments-page/utils/appointments-page.utils";
import { STAFF_APPOINTMENT_SAVED_EVENT } from "../lib/staff-appointment-events";

export type StaffAppointmentsPageTab = "upcoming" | "past";

const SHOW_INACTIVE_STORAGE_KEY = "showInactiveAppointments";

function getStoredShowInactive() {
  if (typeof window === "undefined") {
    return true;
  }

  const stored = window.localStorage.getItem(SHOW_INACTIVE_STORAGE_KEY);

  return stored ? stored === "true" : true;
}

function getEndOfWeek(start: Date, timeZone: string) {
  return addZonedDays(start, 7, timeZone);
}

interface UseStaffAppointmentsPageParams {
  staff: PublicStaffDto;
  staffToken: string;
}

export function useStaffAppointmentsPage({ staff, staffToken }: UseStaffAppointmentsPageParams) {
  const navigate = useNavigate();
  const setStaff = usePublicStaffStore((state) => state.setStaff);

  const timeZone = staff.timeZone;
  const cancellationPolicyHours = staff.owner.cancellationPolicyHours;
  const workingHours = staff.workingHours;
  const workingHourOverrides = staff.workingHourOverrides;

  const [appointments, setAppointments] = useState<AppointmentDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<StaffAppointmentsPageTab>("upcoming");
  const [weekOffset, setWeekOffset] = useState(0);
  const [availabilityBlocks, setAvailabilityBlocks] = useState<AppointmentAvailabilityBlockDto[]>(
    []
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogDefaultDate, setDialogDefaultDate] = useState("");
  const [dialogDefaultStartTime, setDialogDefaultStartTime] = useState("");
  const [isSavingWorkingHourOverride, setIsSavingWorkingHourOverride] = useState(false);
  const [showInactive, setShowInactiveState] = useState(getStoredShowInactive);

  const today = useMemo(() => startOfZonedDay(new Date(), timeZone), [timeZone]);
  const currentWeekStart = useMemo(() => getZonedWeekStart(today, timeZone), [today, timeZone]);
  const hasPastDaysInCurrentWeek = today.getTime() > currentWeekStart.getTime();
  const maxPastWeekOffset = hasPastDaysInCurrentWeek ? 0 : -1;
  const [pastWeekOffset, setPastWeekOffset] = useState(maxPastWeekOffset);

  const selectedWeekStart = useMemo(
    () => addZonedDays(currentWeekStart, weekOffset * 7, timeZone),
    [currentWeekStart, timeZone, weekOffset]
  );

  const weekEnd = useMemo(
    () => getEndOfWeek(selectedWeekStart, timeZone),
    [selectedWeekStart, timeZone]
  );

  const weekDays = useMemo(() => {
    const allWeekDays = getZonedWeekDays(selectedWeekStart, timeZone);

    return weekOffset === 0
      ? allWeekDays.filter((date) => date.getTime() >= today.getTime())
      : allWeekDays;
  }, [selectedWeekStart, today, timeZone, weekOffset]);

  const pastWeekStart = useMemo(
    () => addZonedDays(currentWeekStart, pastWeekOffset * 7, timeZone),
    [currentWeekStart, pastWeekOffset, timeZone]
  );

  const pastWeekEnd = useMemo(
    () => getEndOfWeek(pastWeekStart, timeZone),
    [pastWeekStart, timeZone]
  );

  const pastWeekDays = useMemo(() => {
    const allWeekDays = getZonedWeekDays(pastWeekStart, timeZone);

    return pastWeekOffset === 0
      ? allWeekDays.filter((date) => date.getTime() < today.getTime())
      : allWeekDays;
  }, [pastWeekOffset, pastWeekStart, today, timeZone]);

  const minimumAppointmentDurationMinutes = useMemo(() => {
    const durations = staff.offerings
      .filter((offering) => offering.isActive)
      .filter((offering) => offering.billingMode === OfferingBillingMode.Package)
      .flatMap((offering) => (offering.duration === null ? [] : [offering.duration]));

    return durations.length > 0 ? Math.min(...durations) : null;
  }, [staff.offerings]);

  const visibleUpcomingAppointments = useMemo(
    () =>
      filterAppointmentsByInactiveVisibility(
        appointments.filter((appointment) =>
          isAppointmentWithinRange(appointment, selectedWeekStart, weekEnd)
        ),
        showInactive
      ),
    [appointments, selectedWeekStart, showInactive, weekEnd]
  );

  const visiblePastAppointments = useMemo(
    () =>
      filterAppointmentsByInactiveVisibility(
        appointments.filter((appointment) =>
          isAppointmentWithinRange(appointment, pastWeekStart, pastWeekEnd)
        ),
        showInactive
      ),
    [appointments, pastWeekEnd, pastWeekStart, showInactive]
  );

  const load = useCallback(async () => {
    setIsLoading(true);

    try {
      const data = await fetchPublicStaffAppointments(staffToken);
      setAppointments(data);
    } catch (error) {
      logger.error(error);
      setAppointments([]);
    } finally {
      setIsLoading(false);
    }
  }, [staffToken]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (minimumAppointmentDurationMinutes === null) {
      setAvailabilityBlocks([]);
      return;
    }

    let cancelled = false;

    void fetchPublicStaffCreateAvailability(
      staffToken,
      selectedWeekStart,
      weekEnd,
      minimumAppointmentDurationMinutes
    )
      .then((blocks) => {
        if (!cancelled) {
          setAvailabilityBlocks(blocks);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAvailabilityBlocks([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    appointments,
    minimumAppointmentDurationMinutes,
    selectedWeekStart,
    staffToken,
    weekEnd,
    workingHourOverrides,
    workingHours
  ]);

  const setShowInactive = useCallback((value: boolean) => {
    setShowInactiveState(value);

    if (typeof window !== "undefined") {
      window.localStorage.setItem(SHOW_INACTIVE_STORAGE_KEY, String(value));
    }
  }, []);

  const openCreateDialog = useCallback((date?: string, startTime?: string) => {
    setDialogDefaultDate(date ?? "");
    setDialogDefaultStartTime(startTime ?? "");
    setDialogOpen(true);
  }, []);

  const replaceAppointment = useCallback((updated: AppointmentDto) => {
    setAppointments((current) => {
      const exists = current.some((appointment) => appointment.id === updated.id);

      return exists
        ? current.map((appointment) => (appointment.id === updated.id ? updated : appointment))
        : [...current, updated];
    });
  }, []);

  const removeAppointmentFromList = useCallback((id: number) => {
    setAppointments((current) => current.filter((appointment) => appointment.id !== id));
  }, []);

  useEffect(() => {
    function handleStaffAppointmentSaved(event: Event) {
      replaceAppointment((event as CustomEvent<AppointmentDto>).detail);
    }

    window.addEventListener(STAFF_APPOINTMENT_SAVED_EVENT, handleStaffAppointmentSaved);

    return () => {
      window.removeEventListener(STAFF_APPOINTMENT_SAVED_EVENT, handleStaffAppointmentSaved);
    };
  }, [replaceAppointment]);

  const handleSaved = useCallback(
    (appointment: AppointmentDto) => {
      replaceAppointment(appointment);
    },
    [replaceAppointment]
  );

  const handleWorkingHourOverridesChange = useCallback(
    async (nextWorkingHourOverrides: WorkingHourOverrideDto[]) => {
      if (isSavingWorkingHourOverride) {
        return;
      }

      setIsSavingWorkingHourOverride(true);

      try {
        const updatedStaff = await updatePublicStaffByToken(staffToken, {
          workingHourOverrides: nextWorkingHourOverrides
        });

        setStaff(updatedStaff);
        toast.success(m.settings_working_hours_saved());
      } catch (error) {
        logger.error(error);
        throw error;
      } finally {
        setIsSavingWorkingHourOverride(false);
      }
    },
    [isSavingWorkingHourOverride, setStaff, staffToken]
  );

  const handleCancel = useCallback(
    async (id: number, payload?: AppointmentCancelDto) => {
      const updated = await cancelPublicStaffAppointment(staffToken, id, payload);
      replaceAppointment(updated);
      if (payload?.scope === "thisAndFollowing") {
        await load();
      }
      toast.success(m.appointment_cancelled());
    },
    [load, replaceAppointment, staffToken]
  );

  const handleUncancel = useCallback(
    async (id: number) => {
      const updated = await uncancelPublicStaffAppointment(staffToken, id);
      replaceAppointment(updated);
      toast.success(m.appointment_uncancelled());
    },
    [replaceAppointment, staffToken]
  );

  const handleComplete = useCallback(
    async (id: number) => {
      const updated = await completePublicStaffAppointment(staffToken, id);
      replaceAppointment(updated);
      toast.success(m.appointment_completed());
    },
    [replaceAppointment, staffToken]
  );

  const handleUncomplete = useCallback(
    async (id: number) => {
      const updated = await uncompletePublicStaffAppointment(staffToken, id);
      replaceAppointment(updated);
      toast.success(m.appointment_uncompleted());
    },
    [replaceAppointment, staffToken]
  );

  const handleReschedule = useCallback(
    async (id: number, payload: AppointmentRescheduleDto) => {
      const result = await reschedulePublicStaffAppointment(staffToken, id, payload);
      replaceAppointment(result.appointment);
      if (result.replacementAppointment) {
        replaceAppointment(result.replacementAppointment);
      }
      if (payload.scope === "thisAndFollowing") {
        await load();
      }
      toast.success(m.appointment_rescheduled());
    },
    [load, replaceAppointment, staffToken]
  );

  const handleUndoCharge = useCallback(
    async (id: number) => {
      const result = await undoPublicStaffAppointmentCharge(staffToken, id);
      if (result.appointment) {
        replaceAppointment(result.appointment);
      } else {
        removeAppointmentFromList(id);
      }
      toast.success(m.appointment_charge_undone());
    },
    [removeAppointmentFromList, replaceAppointment, staffToken]
  );

  const handleDelete = useCallback(
    async (id: number, scope?: AppointmentMutationScope) => {
      await deletePublicStaffAppointment(staffToken, id, scope);
      removeAppointmentFromList(id);
      if (scope === "thisAndFollowing") {
        await load();
      }
      toast.success(m.appointment_deleted());
    },
    [load, removeAppointmentFromList, staffToken]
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

  const appointmentActions = useMemo(
    () => ({
      onAppointmentClick: handleAppointmentClick,
      onCancel: handleCancel,
      onComplete: handleComplete,
      onDelete: handleDelete,
      onReschedule: handleReschedule,
      onUncancel: handleUncancel,
      onUncomplete: handleUncomplete,
      onUndoCharge: handleUndoCharge
    }),
    [
      handleAppointmentClick,
      handleCancel,
      handleComplete,
      handleDelete,
      handleReschedule,
      handleUncancel,
      handleUncomplete,
      handleUndoCharge
    ]
  );

  return {
    activeTab,
    appointmentActions,
    cancellationPolicyHours,
    createDialog: {
      defaultDate: dialogDefaultDate,
      defaultStartTime: dialogDefaultStartTime,
      onOpenChange: setDialogOpen,
      onSaved: handleSaved,
      open: dialogOpen
    },
    pastWeek: {
      appointments: visiblePastAppointments,
      isLoading,
      nextDisabled: pastWeekOffset === maxPastWeekOffset,
      onCreateAppointment: openCreateDialog,
      onNextWeek: () =>
        setPastWeekOffset((currentOffset) => Math.min(maxPastWeekOffset, currentOffset + 1)),
      onPreviousWeek: () => setPastWeekOffset((currentOffset) => currentOffset - 1),
      selectedWeekStart: pastWeekStart,
      timeZone,
      weekDays: pastWeekDays
    },
    setActiveTab: (value: string) => setActiveTab(value as StaffAppointmentsPageTab),
    showInactive,
    setShowInactive,
    today,
    timeZone,
    upcomingWeek: {
      appointments: visibleUpcomingAppointments,
      availabilityBlocks,
      isLoading,
      minimumAppointmentDurationMinutes,
      onCreateAppointment: openCreateDialog,
      onWorkingHourOverridesChange: handleWorkingHourOverridesChange,
      onNextWeek: () => setWeekOffset((currentOffset) => currentOffset + 1),
      onPreviousWeek: () => setWeekOffset((currentOffset) => Math.max(0, currentOffset - 1)),
      isSavingWorkingHourOverride,
      previousDisabled: weekOffset === 0,
      selectedWeekStart,
      timeZone,
      workingHourOverrides,
      workingHours,
      weekDays
    }
  };
}
