import { BadRequestException, ConflictException } from "@nestjs/common";
import { AppointmentStatus } from "@verseup/core";
import type { AppointmentWithDetails } from "../../../common/mappers/appointment.mapper";
import { APPOINTMENT_ERRORS } from "../constants/appointment-errors.constants";

type StatusOnly = Pick<AppointmentWithDetails, "status">;
type ParticipantsOnly = Pick<AppointmentWithDetails, "participants">;

export function assertValidAppointmentWindow(startsAt: Date, endsAt: Date): void {
  if (startsAt.getTime() >= endsAt.getTime()) {
    throw new BadRequestException(APPOINTMENT_ERRORS.InvalidWindow);
  }
}

export function assertScheduled(appointment: StatusOnly): void {
  if (appointment.status !== AppointmentStatus.Scheduled) {
    throw new ConflictException(APPOINTMENT_ERRORS.OnlyScheduled);
  }
}

export function assertCompletable(appointment: StatusOnly): void {
  assertScheduled(appointment);
}

export function assertReschedulable(appointment: StatusOnly): void {
  const reschedulable: AppointmentStatus[] = [
    AppointmentStatus.Scheduled,
    AppointmentStatus.Cancelled,
    AppointmentStatus.Completed
  ];

  if (!reschedulable.includes(appointment.status as AppointmentStatus)) {
    throw new ConflictException(APPOINTMENT_ERRORS.OnlyReschedulable);
  }
}

export function assertCancellable(appointment: StatusOnly): void {
  const cancellable: AppointmentStatus[] = [
    AppointmentStatus.Scheduled,
    AppointmentStatus.Completed
  ];

  if (!cancellable.includes(appointment.status as AppointmentStatus)) {
    throw new ConflictException(APPOINTMENT_ERRORS.OnlyScheduledOrCompletedToCancel);
  }
}

export function assertRemovable(appointment: StatusOnly): void {
  const removable: AppointmentStatus[] = [AppointmentStatus.Scheduled, AppointmentStatus.Cancelled];

  if (!removable.includes(appointment.status as AppointmentStatus)) {
    throw new ConflictException(APPOINTMENT_ERRORS.OnlyDeletable);
  }
}

export function assertHasParticipants(appointment: ParticipantsOnly): void {
  if (appointment.participants.length === 0) {
    throw new ConflictException(APPOINTMENT_ERRORS.NoParticipants);
  }
}
