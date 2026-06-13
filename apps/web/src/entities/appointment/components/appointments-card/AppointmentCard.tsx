import {
  AppointmentStatus,
  doesCancellationPolicyApply,
  type AppointmentCancelDto,
  type AppointmentMutationScope,
  type AppointmentRescheduleDto
} from "@verseup/core";
import {
  ArrowTurnBackwardIcon,
  CalendarOffIcon,
  CalendarSyncIcon,
  CancelCircleIcon,
  CheckmarkCircle01Icon,
  Delete02Icon,
  RepeatIcon,
  TimeQuarterPassIcon
} from "@hugeicons/core-free-icons";
import { useState, type ComponentProps } from "react";
import { ClientAvatar } from "~/entities/client/components/ClientAvatar";
import { m } from "~/paraglide/messages";
import { formatZonedTimeRange } from "~/shared/lib/time-zone";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "~/shared/ui/components/icon";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";
import { AppointmentChargeIndicator } from "../AppointmentChargeIndicator";
import { AppointmentPaymentIndicator } from "../AppointmentPaymentIndicator";
import {
  canMarkAppointmentDone,
  getAppointmentPaymentStatus,
  getDisplayStatus
} from "../../utils/appointment.utils";
import { AppointmentCardAvatars } from "./AppointmentCardAvatars";
import type { AppointmentCardAction, AppointmentCardProps } from "./appointment-card.types";
import { AppointmentCancelDialog } from "../AppointmentCancelDialog";
import { AppointmentDeleteDialog } from "../AppointmentDeleteDialog";
import { AppointmentRescheduleDialog } from "../appointment-reschedule-dialog/AppointmentRescheduleDialog";
import {
  AppointmentStatusBadge,
  getAppointmentStatusCardClassName
} from "../appointment-status/AppointmentStatusBadge";
import { AppointmentStatusPopover } from "../appointment-status/AppointmentStatusPopover";
import { AppointmentUndoChargeDialog } from "../AppointmentUndoChargeDialog";
import { getAppointmentDisplayName, getAppointmentTimeClass } from "./utils";

type AppointmentStatusAction = {
  key: AppointmentCardAction;
  icon: ComponentProps<typeof Icon>["icon"];
  label: string;
  onClick: () => void | Promise<void>;
  className?: string;
};

export function AppointmentCard({
  appointment,
  cancellationPolicyHours = null,
  onCancel,
  onUncancel,
  onComplete,
  onReschedule,
  onBeforeRescheduleOpen,
  onUndoCharge,
  onUncomplete,
  onDelete,
  onClick,
  cancellationPolicyMode = "manual",
  rescheduleMode = "manual",
  loadRescheduleAvailability,
  displayMode = "default",
  showStaffAssignment = true,
  showPaymentStatus = true,
  timeZone,
  className
}: AppointmentCardProps) {
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [rescheduleDialogOpen, setRescheduleDialogOpen] = useState(false);
  const [undoChargeDialogOpen, setUndoChargeDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [loadingAction, setLoadingAction] = useState<AppointmentCardAction | null>(null);

  const displayStatus = getDisplayStatus(appointment);
  const paymentStatus = getAppointmentPaymentStatus(appointment);
  const isScheduled = appointment.status === AppointmentStatus.Scheduled;
  const isCancelled = appointment.status === AppointmentStatus.Cancelled;
  const isCompleted = appointment.status === AppointmentStatus.Completed;
  const isRescheduled = appointment.status === AppointmentStatus.Rescheduled;
  const isCharged = appointment.cancellationPolicyApplied || isCompleted;
  const isRecurring = appointment.seriesId !== null;
  const isOutsideRecurringSchedule = appointment.isSeriesOverride;
  const canUndoCharge = isRescheduled || (isScheduled && appointment.cancellationPolicyApplied);
  const shouldOfferCancellationPolicy =
    isScheduled &&
    doesCancellationPolicyApply(new Date(appointment.startsAt), cancellationPolicyHours);
  const canComplete = canMarkAppointmentDone(appointment);

  const timeRange = formatZonedTimeRange(appointment.startsAt, appointment.endsAt, timeZone);
  const displayName = getAppointmentDisplayName(appointment);

  async function executeCancel(payload?: AppointmentCancelDto) {
    if (!onCancel) {
      return;
    }

    setLoadingAction("cancel");

    try {
      await onCancel(appointment.id, payload);
      setCancelDialogOpen(false);
    } finally {
      setLoadingAction(null);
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

  function handleCancelClick() {
    if (!onCancel) {
      return;
    }

    setCancelDialogOpen(true);
  }

  async function handleComplete() {
    if (!onComplete) {
      return;
    }

    setLoadingAction("complete");

    try {
      await onComplete(appointment.id);
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleUncancel() {
    if (!onUncancel) {
      return;
    }

    setLoadingAction("uncancel");

    try {
      await onUncancel(appointment.id);
    } finally {
      setLoadingAction(null);
    }
  }

  async function executeReschedule(payload: AppointmentRescheduleDto) {
    if (!onReschedule) {
      return;
    }

    setLoadingAction("reschedule");

    try {
      await onReschedule(appointment.id, payload);
      setRescheduleDialogOpen(false);
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleReschedule(payload: AppointmentRescheduleDto) {
    await executeReschedule(payload);
  }

  async function handleUncomplete() {
    if (!onUncomplete) {
      return;
    }

    setLoadingAction("uncomplete");

    try {
      await onUncomplete(appointment.id);
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleUndoCharge() {
    if (!onUndoCharge) {
      return;
    }

    setLoadingAction("undoCharge");

    try {
      await onUndoCharge(appointment.id);
      setUndoChargeDialogOpen(false);
    } finally {
      setLoadingAction(null);
    }
  }

  function handleUndoChargeClick() {
    setUndoChargeDialogOpen(true);
  }

  function handleDeleteClick() {
    if (!onDelete) return;
    setDeleteDialogOpen(true);
  }

  async function handleRescheduleClick() {
    if (!onReschedule) {
      return;
    }

    try {
      await onBeforeRescheduleOpen?.(appointment.id);
    } finally {
      setRescheduleDialogOpen(true);
    }
  }

  async function executeDelete(scope?: AppointmentMutationScope) {
    if (!onDelete) return;

    setLoadingAction("delete");

    try {
      await onDelete(appointment.id, scope);
      setDeleteDialogOpen(false);
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleDelete(scope?: AppointmentMutationScope) {
    await executeDelete(scope);
  }

  const statusActions: AppointmentStatusAction[] = [
    ...((isScheduled || isCancelled) && onDelete
      ? [
          {
            key: "delete" as const,
            icon: Delete02Icon,
            label: m.appointment_action_delete(),
            onClick: handleDeleteClick,
            className: "border-destructive/20 text-destructive hover:bg-destructive/10"
          }
        ]
      : []),
    ...(isScheduled && onCancel
      ? [
          {
            key: "cancel" as const,
            icon: CancelCircleIcon,
            label: m.appointment_action_cancel(),
            onClick: handleCancelClick
          }
        ]
      : []),
    ...(isCancelled && onUncancel
      ? [
          {
            key: "uncancel" as const,
            icon: ArrowTurnBackwardIcon,
            label: m.appointment_action_uncancel(),
            onClick: handleUncancel,
            className: "[&>svg]:-scale-y-100"
          }
        ]
      : []),
    ...((isScheduled || isCancelled) && onReschedule
      ? [
          {
            key: "reschedule" as const,
            icon: CalendarSyncIcon,
            label: m.appointment_action_reschedule(),
            onClick: handleRescheduleClick
          }
        ]
      : []),
    ...(canUndoCharge && onUndoCharge
      ? [
          {
            key: "undoCharge" as const,
            icon: ArrowTurnBackwardIcon,
            label: m.appointment_action_undo_charge(),
            onClick: handleUndoChargeClick,
            className: "[&>svg]:-scale-y-100"
          }
        ]
      : []),
    ...(isCompleted && onUncomplete
      ? [
          {
            key: "uncomplete" as const,
            icon: ArrowTurnBackwardIcon,
            label: m.appointment_action_uncomplete(),
            onClick: handleUncomplete,
            className: "[&>svg]:-scale-y-100"
          }
        ]
      : []),
    ...(canComplete && onComplete
      ? [
          {
            key: "complete" as const,
            icon: CheckmarkCircle01Icon,
            label: m.appointment_action_complete(),
            onClick: handleComplete
          }
        ]
      : [])
  ];

  const isClientPage = displayMode === "publicClient";
  const isStaffPage = displayMode === "publicStaff";
  const showInlineStatusActions = isClientPage && statusActions.length > 0;

  return (
    <>
      <div
        className={cn(
          "group flex flex-col gap-2 rounded-[32px] w-full corner-superellipse/1.5 p-3.5 transition-all",
          getAppointmentStatusCardClassName(displayStatus),
          onClick &&
            "cursor-pointer hover:ring-2 hover:ring-background-tertiary has-[button[data-appointment-status-trigger]:hover]:brightness-100",
          className
        )}
        onClick={() => onClick?.(appointment.id)}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-1.5">
            <AppointmentCardAvatars appointment={appointment} />
            <span className="font-medium text-primary">{displayName}</span>
          </div>
        </div>

        <p className="line-clamp-2 text-sm text-text-secondary">
          {appointment.topic
            ? `${appointment.offering.title} - ${appointment.topic}`
            : appointment.offering.title}
        </p>

        {showStaffAssignment && !isClientPage && !isStaffPage && appointment.staff && (
          <div className="flex min-w-0 items-center gap-1.5 text-sm text-text-secondary">
            <ClientAvatar
              avatar={appointment.staff.avatar}
              name={appointment.staff.name}
              seed={appointment.staff.id}
              className="size-5 bg-white"
            />
            <span className="min-w-0 truncate">{appointment.staff.name}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <div
            className={cn(
              "flex items-center gap-1.5 text-sm font-medium",
              getAppointmentTimeClass(appointment)
            )}
          >
            <Icon icon={TimeQuarterPassIcon} className="shrink-0" />
            <span>{timeRange}</span>
          </div>
          <div className="flex justify-center items-center gap-2">
            {isOutsideRecurringSchedule && (
              <TooltipProvider>
                <Tooltip delayDuration={500}>
                  <TooltipTrigger asChild>
                    <Icon
                      icon={CalendarOffIcon}
                      size={18}
                      aria-label={m.appointment_outside_recurring_schedule_indicator()}
                      className="text-status-rescheduled"
                    />
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    {m.appointment_outside_recurring_schedule_indicator()}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {isRecurring && (
              <TooltipProvider>
                <Tooltip delayDuration={500}>
                  <TooltipTrigger asChild>
                    <Icon
                      icon={RepeatIcon}
                      size={18}
                      aria-label={m.appointment_recurring_indicator()}
                      className="text-text-secondary"
                    />
                  </TooltipTrigger>
                  <TooltipContent side="top">{m.appointment_recurring_indicator()}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {isCharged && <AppointmentChargeIndicator />}
            {showPaymentStatus && <AppointmentPaymentIndicator paymentStatus={paymentStatus} />}
          </div>
        </div>

        {showInlineStatusActions && (
          <div
            className={cn(
              "grid gap-2 pt-1",
              statusActions.length === 1 ? "grid-cols-1" : "grid-cols-2"
            )}
            onClick={(event) => event.stopPropagation()}
          >
            {statusActions.map((action) => (
              <button
                key={action.key}
                type="button"
                disabled={loadingAction === action.key}
                onClick={() => {
                  void action.onClick();
                }}
                className={cn(
                  "flex h-9 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-input px-3 text-sm font-medium text-primary transition-all hover:bg-background-secondary-hover disabled:pointer-events-none disabled:opacity-50 corner-superellipse/1.25",
                  action.className
                )}
              >
                <Icon icon={action.icon} className="shrink-0" />
                <span className="min-w-0 truncate">{action.label}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex justify-end">
          <div
            className="flex shrink-0 items-center gap-1 w-full"
            onClick={(event) => event.stopPropagation()}
          >
            {showInlineStatusActions ? (
              <AppointmentStatusBadge status={displayStatus} />
            ) : (
              <AppointmentStatusPopover
                status={displayStatus}
                onCancel={isScheduled && onCancel ? handleCancelClick : undefined}
                onUncancel={isCancelled && onUncancel ? handleUncancel : undefined}
                onComplete={canComplete && onComplete ? handleComplete : undefined}
                onReschedule={
                  (isScheduled || isCancelled) && onReschedule ? handleRescheduleClick : undefined
                }
                onUndoCharge={canUndoCharge && onUndoCharge ? handleUndoChargeClick : undefined}
                onUncomplete={isCompleted && onUncomplete ? handleUncomplete : undefined}
                onDelete={(isScheduled || isCancelled) && onDelete ? handleDeleteClick : undefined}
              />
            )}
          </div>
        </div>
      </div>

      {onCancel && (
        <AppointmentCancelDialog
          open={cancelDialogOpen}
          cancellationPolicyHours={cancellationPolicyHours}
          cancellationPolicyMode={cancellationPolicyMode}
          isCancellationPolicyApplied={appointment.cancellationPolicyApplied}
          shouldOfferCancellationPolicy={shouldOfferCancellationPolicy}
          isLoading={loadingAction === "cancel"}
          onOpenChange={setCancelDialogOpen}
          onConfirm={handleCancel}
          showCommentField={displayMode === "publicClient"}
        />
      )}

      {onReschedule && (
        <AppointmentRescheduleDialog
          open={rescheduleDialogOpen}
          appointment={appointment}
          cancellationPolicyHours={cancellationPolicyHours}
          isLoading={loadingAction === "reschedule"}
          availabilityMode={rescheduleMode}
          isRecurring={isRecurring && displayMode !== "publicClient"}
          loadAvailability={loadRescheduleAvailability}
          onOpenChange={setRescheduleDialogOpen}
          onSubmit={handleReschedule}
          timeZone={timeZone}
        />
      )}

      {onUndoCharge && (
        <AppointmentUndoChargeDialog
          open={undoChargeDialogOpen}
          isLoading={loadingAction === "undoCharge"}
          onOpenChange={setUndoChargeDialogOpen}
          onConfirm={handleUndoCharge}
        />
      )}

      {onDelete && (
        <AppointmentDeleteDialog
          open={deleteDialogOpen}
          isLoading={loadingAction === "delete"}
          isRecurring={isRecurring && displayMode !== "publicClient"}
          recurringWeekdays={appointment.series?.weekdays}
          onOpenChange={setDeleteDialogOpen}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}
