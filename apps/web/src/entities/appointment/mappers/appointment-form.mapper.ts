import {
  AppointmentType,
  addDaysToDateKey,
  getWeekdayFromDateKey,
  getZonedDateKey,
  type AppointmentDto,
  type AppointmentCreateDto,
  type AppointmentRescheduleDto,
  type AppointmentSeriesCreateDto,
  type AppointmentUpdateDto
} from "@verseup/core";
import { appointmentFormToRange, appointmentToFormValues } from "../lib/appointment-scheduling";
import {
  parseSubject,
  type AppointmentRescheduleFormValues,
  type AppointmentEditFormValues,
  type AppointmentFormValues
} from "../types/appointment.types";

export const appointmentFormMapper = {
  toCreateDto(
    values: AppointmentFormValues,
    durationMinutes: number,
    timeZone: string
  ): AppointmentCreateDto {
    const { startsAt, endsAt } = appointmentFormToRange(values, durationMinutes, timeZone);
    const subject = parseSubject(values.subject);

    if (!subject) {
      throw new Error("Invalid appointment subject");
    }

    const base = { startsAt, endsAt, topic: values.topic.trim(), note: null, publicNote: null };

    if (subject.kind === "client") {
      if (!values.clientOfferingId) {
        throw new Error("Client service is required");
      }
      return {
        ...base,
        type: AppointmentType.Individual,
        clientOfferingId: values.clientOfferingId
      };
    }

    return { ...base, type: AppointmentType.Group, groupId: subject.id };
  },

  toSeriesCreateDto(
    values: AppointmentFormValues,
    durationMinutes: number,
    timeZone: string
  ): AppointmentSeriesCreateDto {
    const scheduledValues = resolveFirstRecurringOccurrence(values, timeZone);
    const base = appointmentFormMapper.toCreateDto(scheduledValues, durationMinutes, timeZone);

    return {
      ...base,
      recurrence: {
        enabled: true,
        weekdays: values.recurrenceWeekdayTimes.map((row) => row.weekday),
        weekdayTimes: values.recurrenceWeekdayTimes
      }
    };
  },

  toEditFormValues(appointment: AppointmentDto, timeZone: string): AppointmentEditFormValues {
    const { date, startTime } = appointmentToFormValues(appointment, timeZone);

    return {
      date,
      startTime,
      topic: appointment.topic
    };
  },

  toRescheduleFormValues(
    appointment: AppointmentDto,
    applyCancellationPolicy: boolean,
    timeZone: string
  ): AppointmentRescheduleFormValues {
    const { date, startTime } = appointmentToFormValues(appointment, timeZone);

    return {
      date,
      startTime,
      scope: "single",
      recurrenceStartDate: appointment.seriesOccurrenceDateKey ?? date,
      recurrenceWeekdayTimes: buildRecurrenceWeekdayTimes(appointment, date, startTime),
      applyCancellationPolicy,
      clientRescheduleComment: ""
    };
  },

  toUpdateDto(
    values: AppointmentEditFormValues,
    durationMinutes: number,
    appointment: AppointmentDto,
    timeZone: string
  ): AppointmentUpdateDto {
    const { startsAt, endsAt } = appointmentFormToRange(values, durationMinutes, timeZone);

    return {
      startsAt,
      endsAt,
      topic: values.topic.trim(),
      note: appointment.note ?? null,
      publicNote: appointment.publicNote ?? null
    };
  },

  toRescheduleDto(
    values: AppointmentRescheduleFormValues,
    durationMinutes: number,
    timeZone: string
  ): AppointmentRescheduleDto {
    const recurrenceOccurrence =
      values.scope === "thisAndFollowing"
        ? findFirstMatchingOccurrenceInWeek(
            values.recurrenceStartDate,
            values.recurrenceWeekdayTimes,
            timeZone
          )
        : null;
    const date = recurrenceOccurrence?.date ?? values.date;
    const startTime = recurrenceOccurrence?.startTime ?? values.startTime;
    const { startsAt, endsAt } = appointmentFormToRange(
      { date, startTime },
      durationMinutes,
      timeZone
    );
    const clientRescheduleComment = normalizeOptionalText(values.clientRescheduleComment);

    return {
      startsAt,
      endsAt,
      applyCancellationPolicy:
        values.scope === "thisAndFollowing" ? false : values.applyCancellationPolicy,
      scope: values.scope,
      ...(values.scope === "thisAndFollowing"
        ? {
            recurrence: {
              enabled: true,
              weekdays: values.recurrenceWeekdayTimes.map((row) => row.weekday),
              weekdayTimes: values.recurrenceWeekdayTimes
            }
          }
        : {}),
      ...(clientRescheduleComment === null ? {} : { clientRescheduleComment })
    };
  }
};

function resolveFirstRecurringOccurrence(
  values: AppointmentFormValues,
  timeZone: string
): AppointmentFormValues {
  const now = new Date();
  const anchorDate = values.date || getZonedDateKey(now, timeZone);

  for (let offset = 0; offset <= 7; offset += 1) {
    const date = addDaysToDateKey(anchorDate, offset);
    const row = values.recurrenceWeekdayTimes.find(
      (weekdayTime) => weekdayTime.weekday === getWeekdayFromDateKey(date)
    );

    if (!row) {
      continue;
    }

    const { startsAt } = appointmentFormToRange({ date, startTime: row.startTime }, 1, timeZone);

    if (startsAt.getTime() >= now.getTime() || offset > 0) {
      return {
        ...values,
        date,
        startTime: row.startTime
      };
    }
  }

  const fallback = values.recurrenceWeekdayTimes[0];

  return {
    ...values,
    date: anchorDate,
    startTime: fallback?.startTime ?? values.startTime
  };
}

function findFirstMatchingOccurrenceInWeek(
  dateKey: string,
  weekdayTimes: { weekday: number; startTime: string }[],
  timeZone: string
): { date: string; startTime: string } | null {
  const candidates = buildOccurrenceWeekCandidates(dateKey, weekdayTimes);
  const now = new Date();

  for (const candidate of candidates) {
    const { startsAt } = appointmentFormToRange(
      { date: candidate.date, startTime: candidate.startTime },
      1,
      timeZone
    );

    if (startsAt.getTime() >= now.getTime()) {
      return candidate;
    }
  }

  const firstCandidate = candidates[0];

  return firstCandidate
    ? {
        ...firstCandidate,
        date: addDaysToDateKey(firstCandidate.date, 7)
      }
    : null;
}

function buildOccurrenceWeekCandidates(
  dateKey: string,
  weekdayTimes: { weekday: number; startTime: string }[]
): { date: string; startTime: string }[] {
  const weekStartDateKey = getMondayWeekStartDateKey(dateKey);

  return weekdayTimes
    .map((row) => ({
      date: addDaysToDateKey(weekStartDateKey, weekdayToMondayOffset(row.weekday)),
      startTime: row.startTime
    }))
    .sort((left, right) => {
      const dateDiff = left.date.localeCompare(right.date);

      return dateDiff === 0 ? left.startTime.localeCompare(right.startTime) : dateDiff;
    });
}

function getMondayWeekStartDateKey(dateKey: string): string {
  const weekday = getWeekdayFromDateKey(dateKey);

  return addDaysToDateKey(dateKey, weekday === 0 ? -6 : 1 - weekday);
}

function weekdayToMondayOffset(weekday: number): number {
  return weekday === 0 ? 6 : weekday - 1;
}

function buildRecurrenceWeekdayTimes(
  appointment: AppointmentDto,
  fallbackDate: string,
  fallbackStartTime: string
) {
  if (appointment.series?.weekdayTimes.length) {
    return appointment.series.weekdayTimes;
  }

  return [
    {
      weekday: getWeekdayFromDateKey(appointment.seriesOccurrenceDateKey ?? fallbackDate),
      startTime: fallbackStartTime
    }
  ];
}

function normalizeOptionalText(value: string): string | null {
  const normalized = value.trim();

  return normalized.length > 0 ? normalized : null;
}
