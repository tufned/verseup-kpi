import { AppointmentStatus, type AppointmentDto } from "@verseup/core";

export function getAppointmentDisplayName(appointment: AppointmentDto) {
  return appointment.group?.title ?? appointment.participants[0]?.client.name ?? "";
}

export function getAppointmentTimeClass(appointment: AppointmentDto) {
  const isScheduled = appointment.status === AppointmentStatus.Scheduled;
  const isUpcoming = isScheduled && new Date(appointment.startsAt) > new Date();

  return isScheduled && isUpcoming ? "text-text-accent" : "text-text-tertiary";
}
