import {
  OfferingBillingMode,
  getUserAppAccessState,
  type AppointmentAvailabilityBlockDto,
  type AppointmentCancelDto,
  type AppointmentDto,
  type AppointmentMutationScope,
  type AppointmentRescheduleDto,
  type WorkingHourOverrideDto
} from "@verseup/core";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  cancelAppointment,
  completeAppointment,
  deleteAppointment,
  fetchAppointments,
  fetchAppointmentAvailability,
  rescheduleAppointment,
  uncancelAppointment,
  undoAppointmentCharge,
  uncompleteAppointment,
  useAppointmentsStore
} from "~/entities/appointment";
import { useMyOfferings } from "~/entities/offering/lib/use-my-offerings";
import { updateMyProfile } from "~/entities/user/service/user.service";
import { useTutorTimeZone } from "~/features/session";
import { useSessionStore } from "~/features/session/model";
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
} from "../utils/appointments-page.utils";
import type { StaffFilter } from "../components/AppointmentsWeekTab";

export type AppointmentsPageTab = "upcoming" | "past";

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

export function useAppointmentsPage() {
  const navigate = useNavigate();
  const cancellationPolicyHours = useSessionStore(
    (state) => state.user?.cancellationPolicyHours ?? null
  );
  const user = useSessionStore((state) => state.user);
  const workingHours = useSessionStore((state) => state.user?.workingHours);
  const workingHourOverrides = useSessionStore((state) => state.user?.workingHourOverrides);
  const timeZone = useTutorTimeZone();
  const updateUser = useSessionStore((state) => state.updateUser);
  const appointments = useAppointmentsStore((state) => state.appointments);
  const setAppointments = useAppointmentsStore((state) => state.setAppointments);
  const addAppointment = useAppointmentsStore((state) => state.addAppointment);
  const updateStoreAppointment = useAppointmentsStore((state) => state.updateAppointment);
  const removeAppointment = useAppointmentsStore((state) => state.removeAppointment);
  const { offerings, isLoading: isLoadingOfferings } = useMyOfferings(true);

  const [activeTab, setActiveTab] = useState<AppointmentsPageTab>("upcoming");
  const [weekOffset, setWeekOffset] = useState(0);
  const [pastAppointments, setPastAppointments] = useState<AppointmentDto[]>([]);
  const [loadingUpcoming, setLoadingUpcoming] = useState(false);
  const [loadingPast, setLoadingPast] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogDefaultDate, setDialogDefaultDate] = useState("");
  const [dialogDefaultStartTime, setDialogDefaultStartTime] = useState("");
  const [availabilityBlocks, setAvailabilityBlocks] = useState<AppointmentAvailabilityBlockDto[]>(
    []
  );
  const [isSavingWorkingHourOverride, setIsSavingWorkingHourOverride] = useState(false);
  const [staffFilter, setStaffFilter] = useState<StaffFilter>("all");
  const [showInactive, setShowInactiveState] = useState(getStoredShowInactive);
  const today = useMemo(() => startOfZonedDay(new Date(), timeZone), [timeZone]);
  const canUseStaff = user ? getUserAppAccessState(user).hasTeamsAccess : false;

  const currentWeekStart = useMemo(() => getZonedWeekStart(today, timeZone), [today, timeZone]);
  const hasPastDaysInCurrentWeek = today.getTime() > currentWeekStart.getTime();
  const maxPastWeekOffset = hasPastDaysInCurrentWeek ? 0 : -1;
  const [pastWeekOffset, setPastWeekOffset] = useState(maxPastWeekOffset);

  const selectedWeekStart = useMemo(() => {
    return addZonedDays(currentWeekStart, weekOffset * 7, timeZone);
  }, [currentWeekStart, timeZone, weekOffset]);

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

  const pastWeekStart = useMemo(() => {
    return addZonedDays(currentWeekStart, pastWeekOffset * 7, timeZone);
  }, [currentWeekStart, pastWeekOffset, timeZone]);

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

  const visibleAppointments = useMemo(
    () => filterAppointmentsByInactiveVisibility(appointments, showInactive),
    [appointments, showInactive]
  );

  const visiblePastAppointments = useMemo(
    () => filterAppointmentsByInactiveVisibility(pastAppointments, showInactive),
    [pastAppointments, showInactive]
  );

  const minimumAppointmentDurationMinutes = useMemo(() => {
    const durations = offerings
      .filter((offering) => offering.isActive)
      .filter((offering) => offering.billingMode === OfferingBillingMode.Package)
      .flatMap((offering) => (offering.duration === null ? [] : [offering.duration]));

    return durations.length > 0 ? Math.min(...durations) : null;
  }, [offerings]);

  useEffect(() => {
    let cancelled = false;
    setLoadingUpcoming(true);

    void fetchAppointments(selectedWeekStart, weekEnd)
      .then((data) => {
        if (!cancelled) {
          setAppointments(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setLoadingUpcoming(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedWeekStart, setAppointments, weekEnd]);

  useEffect(() => {
    if (activeTab !== "past") {
      return;
    }

    let cancelled = false;
    setLoadingPast(true);

    void fetchAppointments(pastWeekStart, pastWeekEnd)
      .then((data) => {
        if (!cancelled) {
          setPastAppointments(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setLoadingPast(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, pastWeekEnd, pastWeekStart]);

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

  const handleWorkingHourOverridesChange = useCallback(
    async (nextWorkingHourOverrides: WorkingHourOverrideDto[]) => {
      if (isSavingWorkingHourOverride) {
        return;
      }

      setIsSavingWorkingHourOverride(true);

      try {
        const updatedUser = await updateMyProfile({
          workingHourOverrides: nextWorkingHourOverrides
        });

        updateUser({ workingHourOverrides: updatedUser.workingHourOverrides });
        toast.success(m.settings_working_hours_saved());
      } catch (error) {
        logger.error(error);
        throw error;
      } finally {
        setIsSavingWorkingHourOverride(false);
      }
    },
    [isSavingWorkingHourOverride, updateUser]
  );

  useEffect(() => {
    if (isLoadingOfferings) {
      return;
    }

    if (minimumAppointmentDurationMinutes === null) {
      setAvailabilityBlocks([]);
      return;
    }

    // With teams access, free slots follow the staff filter: a specific staff member
    // shows their own slots, "Unassigned" shows the owner's own slots, and "All" hides
    // free slots entirely.
    let staffScopedId: number | undefined;

    if (canUseStaff) {
      if (staffFilter === "all") {
        setAvailabilityBlocks([]);
        return;
      }

      staffScopedId = typeof staffFilter === "number" ? staffFilter : undefined;
    }

    let cancelled = false;

    void fetchAppointmentAvailability(
      selectedWeekStart,
      weekEnd,
      minimumAppointmentDurationMinutes,
      staffScopedId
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
    canUseStaff,
    isLoadingOfferings,
    minimumAppointmentDurationMinutes,
    selectedWeekStart,
    staffFilter,
    weekEnd,
    workingHourOverrides,
    workingHours,
    timeZone
  ]);

  const syncAppointmentInLists = useCallback(
    (appointment: AppointmentDto) => {
      const isWithinSelectedWeek = isAppointmentWithinRange(
        appointment,
        selectedWeekStart,
        weekEnd
      );
      const isInUpcomingStore = appointments.some((currentAppointment) => {
        return currentAppointment.id === appointment.id;
      });

      if (isWithinSelectedWeek) {
        if (isInUpcomingStore) {
          updateStoreAppointment(appointment);
        } else {
          addAppointment(appointment);
        }
      } else if (isInUpcomingStore) {
        removeAppointment(appointment.id);
      }

      setPastAppointments((currentAppointments) => {
        const isInPastList = currentAppointments.some((currentAppointment) => {
          return currentAppointment.id === appointment.id;
        });
        const isWithinPastWeek = isAppointmentWithinRange(appointment, pastWeekStart, pastWeekEnd);

        if (!isWithinPastWeek) {
          return isInPastList
            ? currentAppointments.filter(
                (currentAppointment) => currentAppointment.id !== appointment.id
              )
            : currentAppointments;
        }

        if (isInPastList) {
          return currentAppointments.map((currentAppointment) =>
            currentAppointment.id === appointment.id ? appointment : currentAppointment
          );
        }

        return [...currentAppointments, appointment];
      });
    },
    [
      addAppointment,
      appointments,
      pastWeekEnd,
      pastWeekStart,
      removeAppointment,
      selectedWeekStart,
      updateStoreAppointment,
      weekEnd
    ]
  );

  const removeAppointmentFromLists = useCallback(
    (id: number) => {
      removeAppointment(id);
      setPastAppointments((currentAppointments) =>
        currentAppointments.filter((appointment) => appointment.id !== id)
      );
    },
    [removeAppointment]
  );

  const handleSaved = useCallback(
    (appointment: AppointmentDto) => {
      syncAppointmentInLists(appointment);
    },
    [syncAppointmentInLists]
  );

  const handleCancel = useCallback(
    async (id: number, payload?: AppointmentCancelDto) => {
      const updated = await cancelAppointment(id, payload);
      syncAppointmentInLists(updated);
      if (payload?.scope === "thisAndFollowing") {
        setAppointments(await fetchAppointments(selectedWeekStart, weekEnd));
      }
      toast.success(m.appointment_cancelled());
    },
    [selectedWeekStart, setAppointments, syncAppointmentInLists, weekEnd]
  );

  const handleComplete = useCallback(
    async (id: number) => {
      const updated = await completeAppointment(id);
      syncAppointmentInLists(updated);
      toast.success(m.appointment_completed());
    },
    [syncAppointmentInLists]
  );

  const handleUncancel = useCallback(
    async (id: number) => {
      const updated = await uncancelAppointment(id);
      syncAppointmentInLists(updated);
      toast.success(m.appointment_uncancelled());
    },
    [syncAppointmentInLists]
  );

  const handleReschedule = useCallback(
    async (id: number, payload: AppointmentRescheduleDto) => {
      const result = await rescheduleAppointment(id, payload);

      syncAppointmentInLists(result.appointment);

      if (result.replacementAppointment) {
        syncAppointmentInLists(result.replacementAppointment);
      }

      if (payload.scope === "thisAndFollowing") {
        setAppointments(await fetchAppointments(selectedWeekStart, weekEnd));
      }

      toast.success(m.appointment_rescheduled());
    },
    [selectedWeekStart, setAppointments, syncAppointmentInLists, weekEnd]
  );

  const handleUncomplete = useCallback(
    async (id: number) => {
      const updated = await uncompleteAppointment(id);
      syncAppointmentInLists(updated);
      toast.success(m.appointment_uncompleted());
    },
    [syncAppointmentInLists]
  );

  const handleDelete = useCallback(
    async (id: number, scope?: AppointmentMutationScope) => {
      await deleteAppointment(id, scope);
      removeAppointmentFromLists(id);
      if (scope === "thisAndFollowing") {
        setAppointments(await fetchAppointments(selectedWeekStart, weekEnd));
      }

      toast.success(m.appointment_deleted());
    },
    [removeAppointmentFromLists, selectedWeekStart, setAppointments, weekEnd]
  );

  const handleUndoCharge = useCallback(
    async (id: number) => {
      const result = await undoAppointmentCharge(id);

      if (result.appointment) {
        syncAppointmentInLists(result.appointment);
      } else {
        removeAppointmentFromLists(id);
      }

      toast.success(m.appointment_charge_undone());
    },
    [removeAppointmentFromLists, syncAppointmentInLists]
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
    canUseStaff,
    createDialog: {
      defaultDate: dialogDefaultDate,
      defaultStartTime: dialogDefaultStartTime,
      onOpenChange: setDialogOpen,
      onSaved: handleSaved,
      open: dialogOpen
    },
    pastWeek: {
      appointments: visiblePastAppointments,
      isLoading: loadingPast,
      nextDisabled: pastWeekOffset === maxPastWeekOffset,
      onCreateAppointment: openCreateDialog,
      onNextWeek: () =>
        setPastWeekOffset((currentOffset) => Math.min(maxPastWeekOffset, currentOffset + 1)),
      onPreviousWeek: () => setPastWeekOffset((currentOffset) => currentOffset - 1),
      selectedWeekStart: pastWeekStart,
      timeZone,
      weekDays: pastWeekDays
    },
    setActiveTab: (value: string) => setActiveTab(value as AppointmentsPageTab),
    showInactive,
    setShowInactive,
    today,
    timeZone,
    upcomingWeek: {
      appointments: visibleAppointments,
      availabilityBlocks,
      isLoading: loadingUpcoming,
      minimumAppointmentDurationMinutes,
      onCreateAppointment: openCreateDialog,
      onWorkingHourOverridesChange: handleWorkingHourOverridesChange,
      onNextWeek: () => setWeekOffset((currentOffset) => currentOffset + 1),
      onPreviousWeek: () => setWeekOffset((currentOffset) => Math.max(0, currentOffset - 1)),
      isSavingWorkingHourOverride,
      previousDisabled: weekOffset === 0,
      selectedWeekStart,
      staffFilter,
      onStaffFilterChange: setStaffFilter,
      timeZone,
      workingHourOverrides,
      workingHours,
      weekDays
    }
  };
}
