import {
  AppointmentStatus,
  AppointmentType,
  doesCancellationPolicyApply,
  type AppointmentAvailabilityBlockDto,
  type AppointmentCancelDto,
  type AppointmentDto,
  type AppointmentMutationScope,
  type AppointmentRescheduleDto
} from "@verseup/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  cancelAppointment,
  cancelPublicClientAppointment,
  canMarkAppointmentDone,
  completeAppointment,
  deleteAppointment,
  fetchAppointmentById,
  fetchPublicClientAppointmentAvailability,
  fetchPublicClientAppointmentById,
  getAppointmentPaymentStatus,
  getAppointmentDurationMinutes,
  getDisplayStatus,
  reschedulePublicClientAppointment,
  rescheduleAppointment,
  uncancelAppointment,
  uncompleteAppointment,
  undoAppointmentCharge,
  updateAppointment,
  useAppointmentsStore
} from "~/entities/appointment";
import { getAppointmentDisplayName } from "~/entities/appointment/components/appointments-card/utils";
import {
  cancelPublicStaffAppointment,
  completePublicStaffAppointment,
  deletePublicStaffAppointment,
  fetchPublicStaffAppointmentById,
  fetchPublicStaffRescheduleAvailability,
  reschedulePublicStaffAppointment,
  uncancelPublicStaffAppointment,
  uncompletePublicStaffAppointment,
  undoPublicStaffAppointmentCharge,
  updatePublicStaffAppointment
} from "~/entities/staff";
import { useAutosaveNote } from "~/features/note-editor";
import { useTutorTimeZone } from "~/features/session";
import { useSessionStore } from "~/features/session/model";
import { m } from "~/paraglide/messages";
import {
  formatZonedDayHeader,
  formatZonedTimeRange,
  resolveTimeZone,
  toZonedDateKey
} from "~/shared/lib/time-zone";
import type {
  AppointmentDetailController,
  AppointmentDetailOptions,
  AppointmentDetailMeta
} from "./appointment-detail.types";

export function useAppointmentDetailPage(
  appointmentId: number,
  options: AppointmentDetailOptions = {}
): AppointmentDetailController {
  const mode = options.mode ?? "private";
  const publicClientOptions = options.publicClient;
  const publicStaffOptions = options.publicStaff;
  const isPublicClientMode = mode === "publicClient";
  const isPublicStaffMode = mode === "publicStaff";
  const isPublicMode = isPublicClientMode || isPublicStaffMode;
  const sessionCancellationPolicyHours = useSessionStore(
    (state) => state.user?.cancellationPolicyHours ?? null
  );
  const tutorTimeZone = useTutorTimeZone();
  const displayTimeZone = isPublicClientMode
    ? resolveTimeZone(publicClientOptions?.timeZone)
    : isPublicStaffMode
      ? resolveTimeZone(publicStaffOptions?.timeZone)
      : tutorTimeZone;
  const cancellationPolicyHours = isPublicMode
    ? isPublicClientMode
      ? (publicClientOptions?.cancellationPolicyHours ?? null)
      : (publicStaffOptions?.cancellationPolicyHours ?? null)
    : sessionCancellationPolicyHours;
  const storeAppointments = useAppointmentsStore((state) => state.appointments);
  const storeUpdateAppointment = useAppointmentsStore((state) => state.updateAppointment);
  const storeRemoveAppointment = useAppointmentsStore((state) => state.removeAppointment);

  const [appointment, setAppointment] = useState<AppointmentDto | null>(
    storeAppointments.find((item) => item.id === appointmentId) ?? null
  );
  const [loading, setLoading] = useState(!appointment);

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [rescheduleDialogOpen, setRescheduleDialogOpen] = useState(false);
  const [undoChargeDialogOpen, setUndoChargeDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fromStore = isPublicMode
      ? null
      : (useAppointmentsStore.getState().appointments.find((item) => item.id === appointmentId) ??
        null);

    setAppointment(fromStore);
    setLoading(!fromStore);
  }, [appointmentId, isPublicMode]);

  useEffect(() => {
    if (appointment || isPublicMode) {
      return;
    }

    const fromStore = storeAppointments.find((item) => item.id === appointmentId) ?? null;
    if (fromStore) {
      setAppointment(fromStore);
      setLoading(false);
    }
  }, [appointment, appointmentId, isPublicMode, storeAppointments]);

  useEffect(() => {
    if (appointment) {
      return;
    }

    let cancelled = false;
    setLoading(true);

    const fetchAppointment =
      isPublicClientMode && publicClientOptions
        ? fetchPublicClientAppointmentById(publicClientOptions.clientToken, appointmentId)
        : isPublicStaffMode && publicStaffOptions
          ? fetchPublicStaffAppointmentById(publicStaffOptions.staffToken, appointmentId)
          : fetchAppointmentById(appointmentId);

    void fetchAppointment
      .then((fetched) => {
        if (!cancelled) {
          setAppointment(fetched);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAppointment(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    appointment,
    appointmentId,
    isPublicClientMode,
    isPublicStaffMode,
    publicClientOptions,
    publicStaffOptions
  ]);

  const applyUpdate = useCallback(
    (updated: AppointmentDto) => {
      setAppointment(updated);
      storeUpdateAppointment(updated);
    },
    [storeUpdateAppointment]
  );
  async function executeCancel(payload: AppointmentCancelDto) {
    if (!appointment) return;
    setActionLoading(true);
    try {
      const updated =
        isPublicClientMode && publicClientOptions
          ? await cancelPublicClientAppointment(
              publicClientOptions.clientToken,
              appointment.id,
              payload
            )
          : isPublicStaffMode && publicStaffOptions
            ? await cancelPublicStaffAppointment(
                publicStaffOptions.staffToken,
                appointment.id,
                payload
              )
            : await cancelAppointment(appointment.id, payload);
      applyUpdate(updated);
      setCancelDialogOpen(false);
      toast.success(m.appointment_cancelled());
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancel(options: {
    applyCancellationPolicy?: boolean;
    clientCancellationComment?: string | null;
  }) {
    await executeCancel({
      ...(options.applyCancellationPolicy === undefined
        ? {}
        : { applyCancellationPolicy: options.applyCancellationPolicy }),
      ...(options.clientCancellationComment === undefined
        ? {}
        : { clientCancellationComment: options.clientCancellationComment })
    });
  }

  async function handleUncancel() {
    if (!appointment) return;
    setActionLoading(true);
    try {
      const updated =
        isPublicStaffMode && publicStaffOptions
          ? await uncancelPublicStaffAppointment(publicStaffOptions.staffToken, appointment.id)
          : await uncancelAppointment(appointment.id);
      applyUpdate(updated);
      toast.success(m.appointment_uncancelled());
    } finally {
      setActionLoading(false);
    }
  }

  async function handleComplete() {
    if (!appointment) return;
    setActionLoading(true);
    try {
      const updated =
        isPublicStaffMode && publicStaffOptions
          ? await completePublicStaffAppointment(publicStaffOptions.staffToken, appointment.id)
          : await completeAppointment(appointment.id);
      applyUpdate(updated);
      toast.success(m.appointment_completed());
    } finally {
      setActionLoading(false);
    }
  }

  async function handleUncomplete() {
    if (!appointment) return;
    setActionLoading(true);
    try {
      const updated =
        isPublicStaffMode && publicStaffOptions
          ? await uncompletePublicStaffAppointment(publicStaffOptions.staffToken, appointment.id)
          : await uncompleteAppointment(appointment.id);
      applyUpdate(updated);
      toast.success(m.appointment_uncompleted());
    } finally {
      setActionLoading(false);
    }
  }

  async function executeReschedule(payload: AppointmentRescheduleDto) {
    if (!appointment) return;
    setActionLoading(true);
    try {
      const result =
        isPublicClientMode && publicClientOptions
          ? await reschedulePublicClientAppointment(
              publicClientOptions.clientToken,
              appointment.id,
              payload
            )
          : isPublicStaffMode && publicStaffOptions
            ? await reschedulePublicStaffAppointment(
                publicStaffOptions.staffToken,
                appointment.id,
                payload
              )
            : await rescheduleAppointment(appointment.id, payload);
      applyUpdate(result.appointment);
      if (result.replacementAppointment) {
        storeUpdateAppointment(result.replacementAppointment);
      }
      setRescheduleDialogOpen(false);
      toast.success(m.appointment_rescheduled());
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReschedule(payload: AppointmentRescheduleDto) {
    await executeReschedule(payload);
  }

  async function handleUndoCharge() {
    if (!appointment) return;
    setActionLoading(true);
    try {
      const result =
        isPublicStaffMode && publicStaffOptions
          ? await undoPublicStaffAppointmentCharge(publicStaffOptions.staffToken, appointment.id)
          : await undoAppointmentCharge(appointment.id);
      if (result.appointment) {
        applyUpdate(result.appointment);
      }
      setUndoChargeDialogOpen(false);
      toast.success(m.appointment_charge_undone());
    } finally {
      setActionLoading(false);
    }
  }

  async function executeDelete(scope?: AppointmentMutationScope) {
    if (!appointment) return;

    setActionLoading(true);
    try {
      if (isPublicStaffMode && publicStaffOptions) {
        await deletePublicStaffAppointment(publicStaffOptions.staffToken, appointment.id, scope);
      } else {
        await deleteAppointment(appointment.id, scope);
      }
      storeRemoveAppointment(appointment.id);
      setDeleteDialogOpen(false);
      toast.success(m.appointment_deleted());

      options.onAfterDelete?.();
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDelete(scope?: AppointmentCancelDto["scope"]) {
    await executeDelete(scope);
  }

  const loadPublicRescheduleAvailability = useCallback(
    async (range: { from: Date; to: Date }): Promise<AppointmentAvailabilityBlockDto[]> => {
      if (!appointment || !publicClientOptions) {
        return [];
      }

      return fetchPublicClientAppointmentAvailability(
        publicClientOptions.clientToken,
        appointment.id,
        range.from,
        range.to
      );
    },
    [appointment, publicClientOptions]
  );

  const loadPublicStaffRescheduleAvailability = useCallback(
    async (range: { from: Date; to: Date }): Promise<AppointmentAvailabilityBlockDto[]> => {
      if (!appointment || !publicStaffOptions) {
        return [];
      }

      return fetchPublicStaffRescheduleAvailability(
        publicStaffOptions.staffToken,
        appointment.id,
        range.from,
        range.to
      );
    },
    [appointment, publicStaffOptions]
  );

  const saveTopic = useCallback(
    async (value: string) => {
      if (!appointment) return;

      const updated =
        isPublicStaffMode && publicStaffOptions
          ? await updatePublicStaffAppointment(publicStaffOptions.staffToken, appointment.id, {
              topic: value.trim()
            })
          : await updateAppointment(appointment.id, { topic: value.trim() });
      applyUpdate(updated);
    },
    [appointment, applyUpdate, isPublicStaffMode, publicStaffOptions]
  );

  const {
    note: topicValue,
    isSavingNote: isSavingTopic,
    handleNoteChange: handleTopicChange
  } = useAutosaveNote({
    initialValue: appointment?.topic ?? "",
    resetKey: `${appointmentId}:topic`,
    onSave: saveTopic
  });

  const savePrivateNote = useCallback(
    async (value: string) => {
      if (!appointment) return;

      const updated =
        isPublicStaffMode && publicStaffOptions
          ? await updatePublicStaffAppointment(publicStaffOptions.staffToken, appointment.id, {
              note: value || null
            })
          : await updateAppointment(appointment.id, { note: value || null });
      applyUpdate(updated);
    },
    [appointment, applyUpdate, isPublicStaffMode, publicStaffOptions]
  );

  const savePublicNote = useCallback(
    async (value: string) => {
      if (!appointment) return;

      const updated =
        isPublicStaffMode && publicStaffOptions
          ? await updatePublicStaffAppointment(publicStaffOptions.staffToken, appointment.id, {
              publicNote: value || null
            })
          : await updateAppointment(appointment.id, { publicNote: value || null });
      applyUpdate(updated);
    },
    [appointment, applyUpdate, isPublicStaffMode, publicStaffOptions]
  );

  const {
    note: privateNote,
    isSavingNote: isSavingPrivateNote,
    handleNoteChange: handlePrivateNoteChange
  } = useAutosaveNote({
    initialValue: appointment?.note ?? "",
    resetKey: `${appointmentId}:private-note`,
    onSave: savePrivateNote
  });

  const {
    note: publicNote,
    isSavingNote: isSavingPublicNote,
    handleNoteChange: handlePublicNoteChange
  } = useAutosaveNote({
    initialValue: appointment?.publicNote ?? "",
    resetKey: `${appointmentId}:public-note`,
    onSave: savePublicNote
  });

  const meta = useMemo<AppointmentDetailMeta | null>(() => {
    if (!appointment) return null;

    const startsAt = new Date(appointment.startsAt);
    const { weekday, day, month } = formatZonedDayHeader(startsAt, displayTimeZone);
    const displayStatus = getDisplayStatus(appointment);
    const paymentStatus = getAppointmentPaymentStatus(appointment);
    const isScheduled = appointment.status === AppointmentStatus.Scheduled;
    const isCancelled = appointment.status === AppointmentStatus.Cancelled;
    const isCompleted = appointment.status === AppointmentStatus.Completed;
    const isRescheduled = appointment.status === AppointmentStatus.Rescheduled;

    const firstParticipantOffering = appointment.participants[0]?.clientOffering;
    const offeringPrice = appointment.offering.price;
    const customPrice = firstParticipantOffering?.customPrice ?? null;
    const effectivePrice = customPrice ?? offeringPrice;
    const effectiveCurrency =
      firstParticipantOffering?.customCurrency ?? appointment.offering.currency;
    const staffCompensation =
      isPublicStaffMode && appointment.staffCompensation ? appointment.staffCompensation : null;
    const displayPrice = staffCompensation?.amount ?? effectivePrice;
    const displayCurrency = staffCompensation?.currency ?? effectiveCurrency;

    return {
      displayStatus,
      paymentStatus,
      isScheduled,
      isCancelled,
      isCompleted,
      isRescheduled,
      isCharged: appointment.cancellationPolicyApplied || isCompleted,
      canUndoCharge:
        !isPublicClientMode &&
        (isRescheduled || (isScheduled && appointment.cancellationPolicyApplied)),
      canComplete: !isPublicClientMode && canMarkAppointmentDone(appointment),
      shouldOfferCancellationPolicy:
        !isPublicClientMode &&
        isScheduled &&
        doesCancellationPolicyApply(new Date(appointment.startsAt), cancellationPolicyHours),
      weekday,
      day,
      month,
      year: Number(toZonedDateKey(startsAt, displayTimeZone).split("-")[0]),
      timeRange: formatZonedTimeRange(appointment.startsAt, appointment.endsAt, displayTimeZone),
      duration: getAppointmentDurationMinutes(appointment.startsAt, appointment.endsAt),
      displayName: getAppointmentDisplayName(appointment),
      isGroup: appointment.type === AppointmentType.Group,
      topic: appointment.topic ?? "",
      price: staffCompensation ? displayPrice : offeringPrice,
      effectivePrice: displayPrice,
      currency: displayCurrency,
      hasCustomPrice: !isPublicStaffMode && customPrice !== null && customPrice !== offeringPrice,
      staffCompensation,
      offeringType: appointment.offering.type,
      billingMode: appointment.offering.billingMode
    };
  }, [
    appointment,
    cancellationPolicyHours,
    displayTimeZone,
    isPublicClientMode,
    isPublicStaffMode
  ]);

  return {
    mode,
    appointment,
    loading,
    cancellationPolicyHours,
    timeZone: displayTimeZone,
    meta,
    topic: {
      value: topicValue,
      isSaving: isSavingTopic,
      readonly: isPublicClientMode,
      handleChange: handleTopicChange
    },
    notes: {
      readonly: isPublicClientMode,
      showPrivateNote: !isPublicClientMode,
      privateNote,
      publicNote,
      isSavingPrivateNote,
      isSavingPublicNote,
      handlePrivateNoteChange,
      handlePublicNoteChange
    },
    dialogs: {
      cancelDialogOpen,
      rescheduleDialogOpen,
      undoChargeDialogOpen,
      deleteDialogOpen,
      actionLoading,
      setCancelDialogOpen,
      setRescheduleDialogOpen,
      setUndoChargeDialogOpen,
      setDeleteDialogOpen
    },
    actions: {
      openCancelDialog: () => setCancelDialogOpen(true),
      openRescheduleDialog: () => setRescheduleDialogOpen(true),
      openUndoChargeDialog: () => setUndoChargeDialogOpen(true),
      openDeleteDialog: () => setDeleteDialogOpen(true),
      handleCancel,
      handleUncancel,
      handleComplete,
      handleUncomplete,
      handleReschedule,
      handleUndoCharge,
      handleDelete,
      loadRescheduleAvailability: isPublicClientMode
        ? loadPublicRescheduleAvailability
        : isPublicStaffMode
          ? loadPublicStaffRescheduleAvailability
          : undefined
    }
  };
}
