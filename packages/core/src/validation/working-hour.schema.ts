import { z } from "zod";

const TIME_OF_DAY_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function timeToMinutes(value: string): number {
  const [hours = 0, minutes = 0] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function isValidISODate(value: string): boolean {
  const [year = 0, month = 0, day = 0] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function validateTimeWindow(value: { startTime: string; endTime: string }, ctx: z.RefinementCtx) {
  if (timeToMinutes(value.startTime) >= timeToMinutes(value.endTime)) {
    ctx.addIssue({
      code: "custom",
      path: ["endTime"],
      message: "End time must be later than start time"
    });
  }
}

const workingHourTimeWindowShape = {
  startTime: z.string().regex(TIME_OF_DAY_REGEX, "Invalid time"),
  endTime: z.string().regex(TIME_OF_DAY_REGEX, "Invalid time")
};

export const workingHourSchema = z
  .object({
    weekday: z.number().int().min(0).max(6),
    ...workingHourTimeWindowShape
  })
  .strict()
  .superRefine(validateTimeWindow);

export type WorkingHourDto = z.infer<typeof workingHourSchema>;

export const workingHoursSchema = z.array(workingHourSchema).max(28);

export const workingHourWindowSchema = z
  .object(workingHourTimeWindowShape)
  .strict()
  .superRefine(validateTimeWindow);

export type WorkingHourWindowDto = z.infer<typeof workingHourWindowSchema>;

export const workingHourOverrideSchema = z
  .object({
    date: z.string().regex(ISO_DATE_REGEX, "Invalid date").refine(isValidISODate, "Invalid date"),
    windows: z.array(workingHourWindowSchema).max(28)
  })
  .strict();

export type WorkingHourOverrideDto = z.infer<typeof workingHourOverrideSchema>;

export const workingHourOverridesSchema = z
  .array(workingHourOverrideSchema)
  .max(366)
  .superRefine((overrides, ctx) => {
    const seenDates = new Set<string>();

    overrides.forEach((override, index) => {
      if (seenDates.has(override.date)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "date"],
          message: "Duplicate date override"
        });
        return;
      }

      seenDates.add(override.date);
    });
  });
