import {
  AppointmentStatus,
  type AppointmentAvailabilityBlockDto,
  type AppointmentDto
} from "@verseup/core";
import {
  addZonedDays,
  fromZonedDateTime,
  startOfZonedDay,
  toZonedDateKey,
  toZonedTime
} from "~/shared/lib/time-zone";
import { buildTimeOptions } from "~/shared/lib/utils/date.utils";

export interface AppointmentDateTimeValues {
  date: string;
  startTime: string;
}

export interface AppointmentRange {
  startsAt: Date;
  endsAt: Date;
}

export interface AppointmentSlotOption extends AppointmentRange {
  date: string;
  startTime: string;
}

export function appointmentToFormValues(
  appointment: AppointmentDto,
  timeZone: string
): AppointmentDateTimeValues {
  return {
    date: toZonedDateKey(appointment.startsAt, timeZone),
    startTime: toZonedTime(appointment.startsAt, timeZone)
  };
}

export function appointmentFormToRange(
  values: AppointmentDateTimeValues,
  durationMinutes: number,
  timeZone: string
): AppointmentRange {
  const startsAt = fromZonedDateTime(values.date, values.startTime, timeZone);
  const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);

  return { startsAt, endsAt };
}

export function getAppointmentDurationMinutes(
  startsAt: Date | string,
  endsAt: Date | string
): number {
  return Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60_000);
}

export function buildAvailabilityRange(
  timeZone: string,
  lookaheadDays: number,
  from: Date = new Date()
): AppointmentRange {
  const startsAt = startOfZonedDay(from, timeZone);
  const endsAt = addZonedDays(startsAt, lookaheadDays, timeZone);

  return { startsAt, endsAt };
}

export function buildZonedDayRange(date: string, timeZone: string): AppointmentRange {
  const startsAt = fromZonedDateTime(date, "00:00", timeZone);
  const endsAt = addZonedDays(startsAt, 1, timeZone);

  return { startsAt, endsAt };
}

export function buildAvailabilitySlotOptions(
  blocks: AppointmentAvailabilityBlockDto[],
  durationMinutes: number,
  stepMinutes = 30,
  timeZone: string
): AppointmentSlotOption[] {
  return blocks.flatMap((block) =>
    buildAvailabilityStarts(block, stepMinutes)
      .filter((startsAt) => {
        const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);
        return endsAt.getTime() <= new Date(block.endsAt).getTime();
      })
      .map((startsAt) => ({
        startsAt,
        endsAt: new Date(startsAt.getTime() + durationMinutes * 60_000),
        date: toZonedDateKey(startsAt, timeZone),
        startTime: toZonedTime(startsAt, timeZone)
      }))
  );
}

export function buildAvailabilityStarts(
  block: AppointmentAvailabilityBlockDto,
  stepMinutes = 30
): Date[] {
  const starts: Date[] = [];
  const blockStartsAt = new Date(block.startsAt);
  const blockEndsAt = new Date(block.endsAt);

  for (
    let startsAt = new Date(blockStartsAt);
    startsAt.getTime() < blockEndsAt.getTime();
    startsAt = new Date(startsAt.getTime() + stepMinutes * 60_000)
  ) {
    starts.push(startsAt);
  }

  return starts;
}

export function groupAppointmentsByZonedDay(
  appointments: AppointmentDto[],
  timeZone: string
): Map<string, AppointmentDto[]> {
  const groupedAppointments = new Map<string, AppointmentDto[]>();

  for (const appointment of appointments) {
    const dateKey = toZonedDateKey(appointment.startsAt, timeZone);
    const dayAppointments = groupedAppointments.get(dateKey);

    if (dayAppointments) {
      dayAppointments.push(appointment);
      continue;
    }

    groupedAppointments.set(dateKey, [appointment]);
  }

  for (const dayAppointments of groupedAppointments.values()) {
    dayAppointments.sort((firstAppointment, secondAppointment) => {
      return (
        new Date(firstAppointment.startsAt).getTime() -
        new Date(secondAppointment.startsAt).getTime()
      );
    });
  }

  return groupedAppointments;
}

export function appointmentBlocksTimeOption(
  appointment: AppointmentDto,
  date: string,
  time: string,
  durationMinutes: number,
  timeZone: string,
  currentAppointmentId?: number
): boolean {
  if (appointment.id === currentAppointmentId) {
    return false;
  }

  if (
    appointment.status !== AppointmentStatus.Scheduled &&
    appointment.status !== AppointmentStatus.Completed
  ) {
    return false;
  }

  const { startsAt, endsAt } = appointmentFormToRange(
    { date, startTime: time },
    durationMinutes,
    timeZone
  );
  const appointmentStartsAt = new Date(appointment.startsAt);
  const appointmentEndsAt = new Date(appointment.endsAt);

  return (
    startsAt.getTime() < appointmentEndsAt.getTime() &&
    endsAt.getTime() > appointmentStartsAt.getTime()
  );
}

export function buildBlockedTimeOptions(
  appointments: AppointmentDto[],
  date: string,
  durationMinutes: number,
  stepMinutes: number,
  timeZone: string,
  currentAppointmentId?: number
): string[] {
  return buildTimeOptions(stepMinutes).filter((time) =>
    appointments.some((appointment) =>
      appointmentBlocksTimeOption(
        appointment,
        date,
        time,
        durationMinutes,
        timeZone,
        currentAppointmentId
      )
    )
  );
}
