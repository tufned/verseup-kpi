import type { AppointmentMutationScope, AppointmentWeekdayTimeDto } from "@verseup/core";

export type AppointmentDisplayStatus =
  | "scheduled"
  | "in_progress"
  | "done"
  | "canceled"
  | "rescheduled";

export type AppointmentPaymentStatus = "paid" | "unpaid";

export type AppointmentSubjectKind = "client" | "group";

export interface AppointmentFormValues {
  subject: string | null;
  clientOfferingId: number | null;
  date: string;
  startTime: string;
  topic: string;
  recurrenceEnabled: boolean;
  recurrenceWeekdayTimes: AppointmentWeekdayTimeDto[];
}

export interface AppointmentEditFormValues {
  date: string;
  startTime: string;
  topic: string;
}

export interface AppointmentRescheduleFormValues {
  date: string;
  startTime: string;
  scope: AppointmentMutationScope;
  recurrenceStartDate: string;
  recurrenceWeekdayTimes: AppointmentWeekdayTimeDto[];
  applyCancellationPolicy: boolean;
  clientRescheduleComment: string;
}

export function parseSubject(
  subject: string | null
): { kind: AppointmentSubjectKind; id: number } | null {
  if (!subject) return null;
  const [kind, raw] = subject.split(":");
  const id = Number(raw);
  if ((kind !== "client" && kind !== "group") || !Number.isFinite(id) || id <= 0) return null;
  return { kind, id };
}

export function buildSubject(kind: AppointmentSubjectKind, id: number): string {
  return `${kind}:${id}`;
}
