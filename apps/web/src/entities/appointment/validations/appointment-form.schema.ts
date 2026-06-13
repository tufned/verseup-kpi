import { z } from "zod";

const TIME_OF_DAY_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const weekdayTimeSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  startTime: z.string()
});

export const appointmentFormSchema = z
  .object({
    subject: z.string().min(1, "Select a client or a group").nullable(),
    clientOfferingId: z.number().int().positive().nullable(),
    date: z.string(),
    startTime: z.string(),
    topic: z.string().max(255),
    recurrenceEnabled: z.boolean(),
    recurrenceWeekdayTimes: z.array(weekdayTimeSchema).max(7)
  })
  .superRefine((val, ctx) => {
    if (!val.subject) {
      ctx.addIssue({ code: "custom", path: ["subject"], message: "Select a client or a group" });
    }

    if (!val.recurrenceEnabled && !val.date) {
      ctx.addIssue({ code: "custom", path: ["date"], message: "Date is required" });
    }

    if (!val.recurrenceEnabled && !TIME_OF_DAY_REGEX.test(val.startTime)) {
      ctx.addIssue({
        code: "custom",
        path: ["startTime"],
        message: val.startTime ? "Invalid time" : "Start time is required"
      });
    }

    if (val.recurrenceEnabled && val.recurrenceWeekdayTimes.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["recurrenceWeekdayTimes"],
        message: "Select at least one weekday"
      });
    }

    if (val.recurrenceEnabled) {
      validateWeekdayTimes(val.recurrenceWeekdayTimes, ctx);
    }
  });

export const appointmentEditFormSchema = z.object({
  date: z.string().min(1, "Date is required"),
  startTime: z.string().min(1, "Start time is required").regex(TIME_OF_DAY_REGEX, "Invalid time"),
  topic: z.string().max(255)
});

export const appointmentRescheduleFormSchema = z
  .object({
    date: z.string().min(1, "Date is required"),
    startTime: z.string(),
    scope: z.enum(["single", "thisAndFollowing"]),
    recurrenceStartDate: z.string(),
    recurrenceWeekdayTimes: z.array(weekdayTimeSchema).max(7),
    applyCancellationPolicy: z.boolean(),
    clientRescheduleComment: z.string().max(10_000)
  })
  .superRefine((val, ctx) => {
    if (val.scope === "single" && !TIME_OF_DAY_REGEX.test(val.startTime)) {
      ctx.addIssue({
        code: "custom",
        path: ["startTime"],
        message: val.startTime ? "Invalid time" : "Start time is required"
      });
    }

    if (val.scope === "thisAndFollowing") {
      if (val.recurrenceWeekdayTimes.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["recurrenceWeekdayTimes"],
          message: "Select at least one weekday"
        });
      }

      validateWeekdayTimes(val.recurrenceWeekdayTimes, ctx);
    }
  })
  .strict();

function validateWeekdayTimes(
  weekdayTimes: { weekday: number; startTime: string }[],
  ctx: z.RefinementCtx
) {
  const seenWeekdays = new Set<number>();

  weekdayTimes.forEach((row, index) => {
    if (seenWeekdays.has(row.weekday)) {
      ctx.addIssue({
        code: "custom",
        path: ["recurrenceWeekdayTimes", index, "weekday"],
        message: "Duplicate weekday"
      });
    }

    seenWeekdays.add(row.weekday);

    if (!TIME_OF_DAY_REGEX.test(row.startTime)) {
      ctx.addIssue({
        code: "custom",
        path: ["recurrenceWeekdayTimes", index, "startTime"],
        message: row.startTime ? "Invalid time" : "Start time is required"
      });
    }
  });
}
