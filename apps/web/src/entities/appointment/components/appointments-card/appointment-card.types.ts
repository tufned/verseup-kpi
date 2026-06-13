import type {
  AppointmentAvailabilityBlockDto,
  AppointmentCancelDto,
  AppointmentDto,
  AppointmentMutationScope,
  AppointmentRescheduleDto
} from "@verseup/core";

export interface AppointmentCardProps {
  appointment: AppointmentDto;
  cancellationPolicyHours?: number | null;
  onCancel?: (id: number, payload?: AppointmentCancelDto) => Promise<void>;
  onUncancel?: (id: number) => Promise<void>;
  onComplete?: (id: number) => Promise<void>;
  onReschedule?: (id: number, payload: AppointmentRescheduleDto) => Promise<void>;
  onBeforeRescheduleOpen?: (id: number) => Promise<void> | void;
  onUndoCharge?: (id: number) => Promise<void>;
  onUncomplete?: (id: number) => Promise<void>;
  onDelete?: (id: number, scope?: AppointmentMutationScope) => Promise<void>;
  onEdit?: (id: number) => void;
  onClick?: (id: number) => void;
  cancellationPolicyMode?: "manual" | "auto";
  rescheduleMode?: "manual" | "slots";
  loadRescheduleAvailability?: (range: {
    from: Date;
    to: Date;
  }) => Promise<AppointmentAvailabilityBlockDto[]>;
  displayMode?: "default" | "publicClient" | "publicStaff";
  showStaffAssignment?: boolean;
  showPaymentStatus?: boolean;
  timeZone: string;
  className?: string;
}

export type AppointmentCardAction =
  | "cancel"
  | "uncancel"
  | "complete"
  | "reschedule"
  | "undoCharge"
  | "uncomplete"
  | "delete";
