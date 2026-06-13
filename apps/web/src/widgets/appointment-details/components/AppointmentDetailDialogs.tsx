import type { AppointmentDto } from "@verseup/core";
import { AppointmentCancelDialog } from "~/entities/appointment/components/AppointmentCancelDialog";
import { AppointmentDeleteDialog } from "~/entities/appointment/components/AppointmentDeleteDialog";
import { AppointmentUndoChargeDialog } from "~/entities/appointment/components/AppointmentUndoChargeDialog";
import { AppointmentRescheduleDialog } from "~/entities/appointment/components/appointment-reschedule-dialog/AppointmentRescheduleDialog";
import type {
  AppointmentDetailActions,
  AppointmentDetailDialogsController,
  AppointmentDetailMeta,
  AppointmentDetailMode
} from "../model/appointment-detail.types";

interface AppointmentDetailDialogsProps {
  appointment: AppointmentDto;
  mode: AppointmentDetailMode;
  cancellationPolicyHours: number | null;
  timeZone: string;
  meta: AppointmentDetailMeta;
  dialogs: AppointmentDetailDialogsController;
  actions: AppointmentDetailActions;
}

export function AppointmentDetailDialogs({
  appointment,
  mode,
  cancellationPolicyHours,
  timeZone,
  meta,
  dialogs,
  actions
}: AppointmentDetailDialogsProps) {
  const isPublicClientMode = mode === "publicClient";
  const isRecurringStaffScopedAppointment = appointment.seriesId !== null && !isPublicClientMode;

  return (
    <>
      <AppointmentCancelDialog
        open={dialogs.cancelDialogOpen}
        cancellationPolicyHours={cancellationPolicyHours}
        cancellationPolicyMode={isPublicClientMode ? "auto" : "manual"}
        isCancellationPolicyApplied={appointment.cancellationPolicyApplied}
        shouldOfferCancellationPolicy={meta.shouldOfferCancellationPolicy}
        isLoading={dialogs.actionLoading}
        onOpenChange={dialogs.setCancelDialogOpen}
        onConfirm={actions.handleCancel}
        showCommentField={isPublicClientMode}
      />

      <AppointmentRescheduleDialog
        open={dialogs.rescheduleDialogOpen}
        appointment={appointment}
        cancellationPolicyHours={cancellationPolicyHours}
        isLoading={dialogs.actionLoading}
        isRecurring={isRecurringStaffScopedAppointment}
        onOpenChange={dialogs.setRescheduleDialogOpen}
        onSubmit={actions.handleReschedule}
        availabilityMode={actions.loadRescheduleAvailability ? "slots" : "manual"}
        loadAvailability={actions.loadRescheduleAvailability}
        timeZone={timeZone}
      />

      <AppointmentUndoChargeDialog
        open={dialogs.undoChargeDialogOpen}
        isLoading={dialogs.actionLoading}
        onOpenChange={dialogs.setUndoChargeDialogOpen}
        onConfirm={actions.handleUndoCharge}
      />

      <AppointmentDeleteDialog
        open={dialogs.deleteDialogOpen}
        isLoading={dialogs.actionLoading}
        isRecurring={isRecurringStaffScopedAppointment}
        recurringWeekdays={appointment.series?.weekdays}
        onOpenChange={dialogs.setDeleteDialogOpen}
        onConfirm={actions.handleDelete}
      />
    </>
  );
}
