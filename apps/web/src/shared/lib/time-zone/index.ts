import {
  DEFAULT_TIME_ZONE,
  addZonedDays as addDaysInTimeZone,
  getSupportedTimeZones,
  getZonedDateKey,
  getZonedStartOfDay,
  getZonedTimeOfDay,
  getZonedWeekStart as getWeekStartInTimeZone,
  getZonedWeekday,
  isValidTimeZone,
  zonedDateTimeToUtc
} from "@verseup/core";

export interface TimeZoneOption {
  value: string;
  label: string;
}

export function resolveTimeZone(value: string | null | undefined): string {
  const timeZone = value?.trim();

  return timeZone && isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
}

export function toZonedDateKey(date: Date | string, timeZone: string): string {
  return getZonedDateKey(new Date(date), timeZone);
}

export function toZonedTime(date: Date | string, timeZone: string): string {
  return getZonedTimeOfDay(new Date(date), timeZone);
}

export function fromZonedDateTime(date: string, time: string, timeZone: string): Date {
  return zonedDateTimeToUtc(date, time, timeZone);
}

export function startOfZonedDay(date: Date | string, timeZone: string): Date {
  return getZonedStartOfDay(new Date(date), timeZone);
}

export function addZonedDays(date: Date | string, days: number, timeZone: string): Date {
  return addDaysInTimeZone(new Date(date), days, timeZone);
}

export function getZonedWeekStart(date: Date | string, timeZone: string): Date {
  return getWeekStartInTimeZone(new Date(date), timeZone);
}

export function getZonedWeekDays(weekStart: Date | string, timeZone: string): Date[] {
  return Array.from({ length: 7 }, (_, index) => addZonedDays(weekStart, index, timeZone));
}

export function getZonedWeekdayNumber(date: Date | string, timeZone: string): number {
  return getZonedWeekday(new Date(date), timeZone);
}

export function isSameZonedDay(left: Date | string, right: Date | string, timeZone: string) {
  return toZonedDateKey(left, timeZone) === toZonedDateKey(right, timeZone);
}

export function formatZonedDate(
  date: Date | string,
  timeZone: string,
  options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "short",
    day: "numeric"
  },
  locale?: Intl.LocalesArgument
): string {
  return new Date(date).toLocaleDateString(locale, { ...options, timeZone });
}

export function formatZonedDateTime(
  date: Date | string,
  timeZone: string,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short"
  },
  locale?: Intl.LocalesArgument
): string {
  return new Date(date).toLocaleString(locale, { ...options, timeZone });
}

export function formatZonedDateWithWeekday(date: Date | string, timeZone: string): string {
  return formatZonedDate(
    date,
    timeZone,
    {
      weekday: "long",
      year: "numeric",
      month: "short",
      day: "numeric"
    },
    undefined
  );
}

export function formatZonedTimeRange(
  startsAt: Date | string,
  endsAt: Date | string,
  timeZone: string
): string {
  const formatter = (date: Date) =>
    date.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone
    });

  return `${formatter(new Date(startsAt))} - ${formatter(new Date(endsAt))}`;
}

export function formatZonedWeekRange(weekStart: Date | string, timeZone: string): string {
  const weekEnd = addZonedDays(weekStart, 6, timeZone);
  const options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" };
  const start = formatZonedDate(weekStart, timeZone, options, "en-GB");
  const end = formatZonedDate(weekEnd, timeZone, options, "en-GB");

  return `${start} - ${end}`;
}

export function formatZonedDayHeader(
  date: Date | string,
  timeZone: string
): { weekday: string; day: string; month: string } {
  return {
    weekday: formatZonedDate(date, timeZone, { weekday: "long" }, "en-GB"),
    day: String(Number(toZonedDateKey(date, timeZone).split("-")[2])),
    month: formatZonedDate(date, timeZone, { month: "short" }, "en-GB").toUpperCase()
  };
}

export function formatTimeZoneLabel(timeZone: string): string {
  const city = timeZone.split("/").pop()?.replaceAll("_", " ") ?? timeZone;

  return `${city} (${timeZone})`;
}

export function getTimeZoneOptions(): TimeZoneOption[] {
  return getSupportedTimeZones().map((timeZone) => ({
    value: timeZone,
    label: formatTimeZoneLabel(timeZone)
  }));
}
