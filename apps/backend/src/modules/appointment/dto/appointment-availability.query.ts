import { z } from "zod";

const MAX_AVAILABILITY_RANGE_DAYS = 120;

export const appointmentAvailabilityQuerySchema = z
  .object({
    from: z.coerce.date(),
    to: z.coerce.date(),
    minDurationMinutes: z.coerce
      .number()
      .int()
      .positive()
      .max(24 * 60)
      .optional(),
    staffId: z.coerce.number().int().positive().optional()
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.from.getTime() >= value.to.getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "`to` must be later than `from`"
      });
    }

    if (
      value.to.getTime() - value.from.getTime() >
      MAX_AVAILABILITY_RANGE_DAYS * 24 * 60 * 60 * 1000
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: `Availability range cannot exceed ${MAX_AVAILABILITY_RANGE_DAYS} days`
      });
    }
  });

export type AppointmentAvailabilityQuery = z.infer<typeof appointmentAvailabilityQuerySchema>;
