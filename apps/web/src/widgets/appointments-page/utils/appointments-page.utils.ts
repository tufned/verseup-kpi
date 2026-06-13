import { AppointmentStatus, type AppointmentDto } from "@verseup/core";

export function isAppointmentInactive(appointment: AppointmentDto) {
  return (
    appointment.status === AppointmentStatus.Cancelled ||
    appointment.status === AppointmentStatus.Rescheduled
  );
}

export function filterAppointmentsByInactiveVisibility(
  appointments: AppointmentDto[],
  showInactive: boolean
) {
  if (showInactive) {
    return appointments;
  }

  return appointments.filter((appointment) => !isAppointmentInactive(appointment));
}

export function isAppointmentWithinRange(appointment: AppointmentDto, start: Date, end: Date) {
  const startsAt = new Date(appointment.startsAt);

  return startsAt >= start && startsAt < end;
}
