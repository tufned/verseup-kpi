import { AppointmentStatus, type AppointmentDto } from "@verseup/core";
import type {
  AppointmentDisplayStatus,
  AppointmentPaymentStatus
} from "../types/appointment.types";

export function getDisplayStatus(
  appointment: AppointmentDto,
  now: Date = new Date()
): AppointmentDisplayStatus {
  if (appointment.status === AppointmentStatus.Completed) return "done";
  if (appointment.status === AppointmentStatus.Cancelled) return "canceled";
  if (appointment.status === AppointmentStatus.Rescheduled) return "rescheduled";

  const startsAt = new Date(appointment.startsAt);
  const endsAt = new Date(appointment.endsAt);

  if (startsAt.getTime() <= now.getTime() && endsAt.getTime() > now.getTime()) {
    return "in_progress";
  }

  return "scheduled";
}

export function getAppointmentPaymentStatus(
  appointment: Pick<AppointmentDto, "participants">
): AppointmentPaymentStatus {
  const allPaid =
    appointment.participants.length > 0 &&
    appointment.participants.every((participant) => participant.clientOffering.balance > 0);

  return allPaid ? "paid" : "unpaid";
}

export function canMarkAppointmentDone(appointment: Pick<AppointmentDto, "status">): boolean {
  return appointment.status === AppointmentStatus.Scheduled;
}
