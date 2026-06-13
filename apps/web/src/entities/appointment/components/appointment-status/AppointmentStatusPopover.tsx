import {
  ArrowTurnBackwardIcon,
  CalendarSyncIcon,
  CancelCircleIcon,
  CheckmarkCircle01Icon,
  Delete02Icon
} from "@hugeicons/core-free-icons";
import { useState } from "react";
import type { AppointmentDisplayStatus } from "../../types/appointment.types";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "~/shared/ui/components/icon";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";
import {
  AppointmentStatusBadge,
  getAppointmentStatusRingClassName
} from "./AppointmentStatusBadge";

interface AppointmentStatusPopoverProps {
  status: AppointmentDisplayStatus;
  onCancel?: () => void;
  onUncancel?: () => void;
  onComplete?: () => void;
  onReschedule?: () => void;
  onUndoCharge?: () => void;
  onUncomplete?: () => void;
  onDelete?: () => void;
}

interface AppointmentStatusActionButtonProps {
  className?: string;
  icon: React.ComponentProps<typeof Icon>["icon"];
  label: string;
  onClick: () => void;
}

function AppointmentStatusActionButton({
  className,
  icon,
  label,
  onClick
}: AppointmentStatusActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2.5 rounded-full px-2.5 py-2 text-left text-sm font-medium transition-colors hover:bg-popup-muted corner-superellipse/1.25 text-popup-foreground",
        className
      )}
    >
      <Icon icon={icon} className="shrink-0 text-current" />
      {label}
    </button>
  );
}

export function AppointmentStatusPopover({
  status,
  onCancel,
  onUncancel,
  onComplete,
  onReschedule,
  onUndoCharge,
  onUncomplete,
  onDelete
}: AppointmentStatusPopoverProps) {
  const [open, setOpen] = useState(false);
  const hasActions = Boolean(
    onCancel || onUncancel || onComplete || onReschedule || onUndoCharge || onUncomplete || onDelete
  );

  function handleAction(action: () => void) {
    setOpen(false);

    window.setTimeout(() => {
      action();
    }, 0);
  }

  if (!hasActions) {
    return <AppointmentStatusBadge status={status} />;
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-appointment-status-trigger
          className={cn(
            "cursor-pointer w-full rounded-full corner-superellipse/1.25 outline-none hover:ring-4 transition-all transition-duration-100",
            getAppointmentStatusRingClassName(status)
          )}
          onClick={(event) => event.stopPropagation()}
        >
          <AppointmentStatusBadge status={status} />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        side="top"
        className="p-1.5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="space-y-1">
          {onDelete && (
            <AppointmentStatusActionButton
              icon={Delete02Icon}
              label={m.appointment_action_delete()}
              onClick={() => handleAction(onDelete)}
              className="text-destructive hover:bg-destructive/10"
            />
          )}

          {onCancel && (
            <AppointmentStatusActionButton
              icon={CancelCircleIcon}
              label={m.appointment_action_cancel()}
              onClick={() => handleAction(onCancel)}
            />
          )}
          {onUncancel && (
            <AppointmentStatusActionButton
              icon={ArrowTurnBackwardIcon}
              label={m.appointment_action_uncancel()}
              onClick={() => handleAction(onUncancel)}
              className="[&>svg]:-scale-y-100"
            />
          )}

          {onReschedule && (
            <AppointmentStatusActionButton
              icon={CalendarSyncIcon}
              label={m.appointment_action_reschedule()}
              onClick={() => handleAction(onReschedule)}
            />
          )}

          {onUndoCharge && (
            <AppointmentStatusActionButton
              icon={ArrowTurnBackwardIcon}
              label={m.appointment_action_undo_charge()}
              onClick={() => handleAction(onUndoCharge)}
              className="[&>svg]:-scale-y-100"
            />
          )}

          {onUncomplete && (
            <AppointmentStatusActionButton
              icon={ArrowTurnBackwardIcon}
              label={m.appointment_action_uncomplete()}
              onClick={() => handleAction(onUncomplete)}
              className="[&>svg]:-scale-y-100"
            />
          )}
          {onComplete && (
            <AppointmentStatusActionButton
              icon={CheckmarkCircle01Icon}
              label={m.appointment_action_complete()}
              onClick={() => handleAction(onComplete)}
            />
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
