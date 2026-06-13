import { z } from "zod";

export const appointmentListQuerySchema = z
  .object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    clientId: z.coerce.number().int().positive().optional(),
    groupId: z.coerce.number().int().positive().optional()
  })
  .strict()
  .superRefine((value, ctx) => {
    if ((value.from && !value.to) || (value.to && !value.from)) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "`from` and `to` must be provided together"
      });
      return;
    }

    if (value.from && value.to && value.from.getTime() >= value.to.getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "`to` must be later than `from`"
      });
    }

    if (!value.from && !value.to && !value.clientId && !value.groupId) {
      ctx.addIssue({
        code: "custom",
        path: ["from"],
        message: "Provide a date range, clientId, or groupId"
      });
    }

    if (value.clientId && value.groupId) {
      ctx.addIssue({
        code: "custom",
        path: ["groupId"],
        message: "Provide either clientId or groupId, not both"
      });
    }
  });

export type AppointmentListQuery = z.infer<typeof appointmentListQuerySchema>;
