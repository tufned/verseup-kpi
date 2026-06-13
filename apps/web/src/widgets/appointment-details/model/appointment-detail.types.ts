import type { Dispatch, SetStateAction } from "react";
import type {
  AppointmentAvailabilityBlockDto,
  AppointmentCancelDto,
  AppointmentDto,
  AppointmentRescheduleDto,
  AppointmentStaffCompensationDto,
  Currency
} from "@verseup/core";
import type { AppointmentDisplayStatus, AppointmentPaymentStatus } from "~/entities/appointment";

export type AppointmentDetailMode = "private" | "publicClient" | "publicStaff";

export interface AppointmentDetailPublicClientOptions {
  clientToken: string;
  cancellationPolicyHours: number | null;
  timeZone: string;
  tutorTimeZone: string;
}

export interface AppointmentDetailPublicStaffOptions {
  staffToken: string;
  cancellationPolicyHours: number | null;
  timeZone: string;
}

export interface AppointmentDetailOptions {
  mode?: AppointmentDetailMode;
  publicClient?: AppointmentDetailPublicClientOptions;
  publicStaff?: AppointmentDetailPublicStaffOptions;
  showStaffAssignment?: boolean;
  onAfterDelete?: () => void;
  onAfterChange?: () => void;
}

export interface AppointmentDetailMeta {
  displayStatus: AppointmentDisplayStatus;
  paymentStatus: AppointmentPaymentStatus;
  isScheduled: boolean;
  isCancelled: boolean;
  isCompleted: boolean;
  isRescheduled: boolean;
  isCharged: boolean;
  canUndoCharge: boolean;
  canComplete: boolean;
  shouldOfferCancellationPolicy: boolean;
  weekday: string;
  day: string;
  month: string;
  year: number;
  timeRange: string;
  duration: number;
  displayName: string;
  isGroup: boolean;
  topic: string;
  price: number;
  effectivePrice: number;
  currency: Currency;
  hasCustomPrice: boolean;
  staffCompensation: AppointmentStaffCompensationDto | null;
  offeringType: string;
  billingMode: string;
}

export interface AppointmentDetailTopicController {
  value: string;
  isSaving: boolean;
  readonly: boolean;
  handleChange: (value: string) => void;
}

export interface AppointmentDetailNotesController {
  readonly: boolean;
  showPrivateNote: boolean;
  privateNote: string;
  publicNote: string;
  isSavingPrivateNote: boolean;
  isSavingPublicNote: boolean;
  handlePrivateNoteChange: (value: string) => void;
  handlePublicNoteChange: (value: string) => void;
}

export interface AppointmentDetailDialogsController {
  cancelDialogOpen: boolean;
  rescheduleDialogOpen: boolean;
  undoChargeDialogOpen: boolean;
  deleteDialogOpen: boolean;
  actionLoading: boolean;
  setCancelDialogOpen: Dispatch<SetStateAction<boolean>>;
  setRescheduleDialogOpen: Dispatch<SetStateAction<boolean>>;
  setUndoChargeDialogOpen: Dispatch<SetStateAction<boolean>>;
  setDeleteDialogOpen: Dispatch<SetStateAction<boolean>>;
}

export interface AppointmentDetailActions {
  openCancelDialog: () => void;
  openRescheduleDialog: () => void;
  openUndoChargeDialog: () => void;
  openDeleteDialog: () => void;
  handleCancel: (options: {
    applyCancellationPolicy?: boolean;
    clientCancellationComment?: string | null;
  }) => Promise<void>;
  handleUncancel: () => Promise<void>;
  handleComplete: () => Promise<void>;
  handleUncomplete: () => Promise<void>;
  handleReschedule: (payload: AppointmentRescheduleDto) => Promise<void>;
  handleUndoCharge: () => Promise<void>;
  handleDelete: (scope?: AppointmentCancelDto["scope"]) => Promise<void>;
  loadRescheduleAvailability?: (range: {
    from: Date;
    to: Date;
  }) => Promise<AppointmentAvailabilityBlockDto[]>;
}

export interface AppointmentDetailController {
  mode: AppointmentDetailMode;
  appointment: AppointmentDto | null;
  loading: boolean;
  cancellationPolicyHours: number | null;
  timeZone: string;
  meta: AppointmentDetailMeta | null;
  topic: AppointmentDetailTopicController;
  notes: AppointmentDetailNotesController;
  dialogs: AppointmentDetailDialogsController;
  actions: AppointmentDetailActions;
}
