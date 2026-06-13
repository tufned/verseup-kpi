import type { AppointmentDisplayStatus } from "~/entities/appointment";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";

const STATUS_COLOR: Record<AppointmentDisplayStatus, string> = {
  scheduled: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  in_progress: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  done: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  canceled: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
  rescheduled: "bg-bg-status-charged text-status-charged"
};

interface AppointmentStatusLabelProps {
  status: AppointmentDisplayStatus;
}

export function AppointmentStatusLabel({ status }: AppointmentStatusLabelProps) {
  const labels: Record<AppointmentDisplayStatus, () => string> = {
    scheduled: m.appointment_status_scheduled,
    in_progress: m.appointment_status_in_progress,
    done: m.appointment_status_done,
    canceled: m.appointment_status_canceled,
    rescheduled: m.appointment_status_rescheduled
  };

  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-sm font-medium",
        STATUS_COLOR[status]
      )}
    >
      {labels[status]()}
    </span>
  );
}
