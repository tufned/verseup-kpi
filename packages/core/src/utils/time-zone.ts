import { DEFAULT_TIME_ZONE } from "../constants/common.js";

export interface TimeZoneParts {
  day: number;
  hour: number;
  minute: number;
  month: number;
  second: number;
  year: number;
}

const timeZoneFormatterCache = new Map<string, Intl.DateTimeFormat>();

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone.trim()) {
    return false;
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function getSupportedTimeZones(): string[] {
  const supportedValuesOf = (
    Intl as unknown as {
      supportedValuesOf?: (key: "timeZone") => string[];
    }
  ).supportedValuesOf;
  const timeZones =
    typeof supportedValuesOf === "function"
      ? supportedValuesOf.call(Intl, "timeZone")
      : [
          "Africa/Cairo",
          "America/Chicago",
          "America/Los_Angeles",
          "America/New_York",
          "America/Toronto",
          "Asia/Dubai",
          "Asia/Tokyo",
          "Australia/Sydney",
          "Europe/Berlin",
          "Europe/Kyiv",
          "Europe/London",
          "Europe/Madrid",
          "Europe/Paris",
          "Europe/Warsaw",
          "UTC"
        ];

  return [...new Set([DEFAULT_TIME_ZONE, "UTC", ...timeZones])].sort((left, right) =>
    left.localeCompare(right)
  );
}

export function getTimeZoneParts(date: Date, timeZone: string): TimeZoneParts {
  const formatter = getTimeZoneFormatter(timeZone);
  const parts = formatter.formatToParts(date);
  const values = new Map(parts.map((part) => [part.type, part.value]));

  return {
    year: Number(values.get("year")),
    month: Number(values.get("month")),
    day: Number(values.get("day")),
    hour: Number(values.get("hour")),
    minute: Number(values.get("minute")),
    second: Number(values.get("second"))
  };
}

export function getZonedDateKey(date: Date, timeZone: string): string {
  return datePartsToKey(getTimeZoneParts(date, timeZone));
}

export function getZonedTimeOfDay(date: Date, timeZone: string): string {
  const parts = getTimeZoneParts(date, timeZone);

  return minutesToTimeString(parts.hour * 60 + parts.minute);
}

export function getZonedWeekday(date: Date, timeZone: string): number {
  return getWeekdayFromDateKey(getZonedDateKey(date, timeZone));
}

export function getZonedStartOfDay(date: Date, timeZone: string): Date {
  return zonedDateTimeToUtc(getZonedDateKey(date, timeZone), "00:00", timeZone);
}

export function getZonedWeekStart(date: Date, timeZone: string): Date {
  const dateKey = getZonedDateKey(date, timeZone);
  const weekday = getWeekdayFromDateKey(dateKey);
  const daysToMonday = weekday === 0 ? -6 : 1 - weekday;

  return zonedDateTimeToUtc(addDaysToDateKey(dateKey, daysToMonday), "00:00", timeZone);
}

export function addZonedDays(date: Date, days: number, timeZone: string): Date {
  return zonedDateTimeToUtc(
    addDaysToDateKey(getZonedDateKey(date, timeZone), days),
    "00:00",
    timeZone
  );
}

export function zonedDateTimeToUtc(dateKey: string, time: string, timeZone: string): Date {
  const { year, month, day } = parseDateKey(dateKey);
  const [hour, minute] = time.split(":").map(Number);
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0));
  const firstOffset = getTimeZoneOffsetMs(utcGuess, timeZone);
  const candidate = new Date(utcGuess.getTime() - firstOffset);
  const correctedOffset = getTimeZoneOffsetMs(candidate, timeZone);

  return new Date(utcGuess.getTime() - correctedOffset);
}

export function datePartsToKey(parts: Pick<TimeZoneParts, "year" | "month" | "day">): string {
  return [
    String(parts.year).padStart(4, "0"),
    String(parts.month).padStart(2, "0"),
    String(parts.day).padStart(2, "0")
  ].join("-");
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const { year, month, day } = parseDateKey(dateKey);
  const date = new Date(Date.UTC(year, month - 1, day + days));

  return datePartsToKey({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate()
  });
}

export function getWeekdayFromDateKey(dateKey: string): number {
  const { year, month, day } = parseDateKey(dateKey);

  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function getTimeZoneFormatter(timeZone: string): Intl.DateTimeFormat {
  const cached = timeZoneFormatterCache.get(timeZone);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });

  timeZoneFormatterCache.set(timeZone, formatter);

  return formatter;
}

function parseDateKey(dateKey: string): { year: number; month: number; day: number } {
  const parts = dateKey.split("-").map(Number);
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new Error(`Invalid date key: ${dateKey}`);
  }

  return { year, month, day };
}

function minutesToTimeString(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function getTimeZoneOffsetMs(date: Date, timeZone: string): number {
  const parts = getTimeZoneParts(date, timeZone);
  const localAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );

  return localAsUtc - date.getTime();
}
