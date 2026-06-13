import {
  CheckmarkCircle01Icon,
  CancelCircleIcon,
  CalendarSyncIcon,
  Clock05Icon,
  Calendar04Icon
} from "@hugeicons/core-free-icons";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Icon, type IconSvgElement } from "~/shared/ui/components/icon";
import type { AppointmentDisplayStatus } from "../../types/appointment.types";

const STATUS_CONFIG: Record<
  AppointmentDisplayStatus,
  {
    label: () => string;
    icon: IconSvgElement;
    className: string;
    cardClassName: string;
    ringClassName: string;
  }
> = {
  scheduled: {
    label: () => m.appointment_status_scheduled(),
    icon: Calendar04Icon,
    className: "bg-background-secondary text-text-secondary",
    cardClassName: "bg-background-secondary",
    ringClassName: "ring-text-secondary/20"
  },
  in_progress: {
    label: () => m.appointment_status_in_progress(),
    icon: Clock05Icon,
    className: "bg-bg-status-in-progress text-status-in-progress",
    cardClassName: "bg-bg-status-in-progress",
    ringClassName: "ring-status-in-progress/20"
  },
  done: {
    label: () => m.appointment_status_done(),
    icon: CheckmarkCircle01Icon,
    className: "bg-bg-status-done text-status-done",
    cardClassName: "bg-background-secondary",
    ringClassName: "ring-status-done/20"
  },
  canceled: {
    label: () => m.appointment_status_canceled(),
    icon: CancelCircleIcon,
    className: "bg-bg-status-canceled text-status-canceled",
    cardClassName: "bg-bg-status-canceled",
    ringClassName: "ring-status-canceled/20"
  },
  rescheduled: {
    label: () => m.appointment_status_rescheduled(),
    icon: CalendarSyncIcon,
    className: "bg-bg-status-rescheduled text-status-rescheduled",
    cardClassName: "bg-bg-status-rescheduled",
    ringClassName: "ring-status-rescheduled/20"
  }
};

export function getAppointmentStatusCardClassName(status: AppointmentDisplayStatus) {
  return STATUS_CONFIG[status].cardClassName;
}

export function getAppointmentStatusRingClassName(status: AppointmentDisplayStatus) {
  return STATUS_CONFIG[status].ringClassName;
}

interface AppointmentStatusBadgeProps {
  status: AppointmentDisplayStatus;
}

export function AppointmentStatusBadge({ status }: AppointmentStatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={cn(
        "inline-flex w-full items-center justify-center gap-1.5 rounded-full corner-superellipse/1.25 px-2.5 py-1.5 text-sm font-medium",
        config.className
      )}
    >
      <Icon icon={config.icon} size={18} className="shrink-0" />
      {config.label()}
    </span>
  );
}
