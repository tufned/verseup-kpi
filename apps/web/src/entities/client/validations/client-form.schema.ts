import { z } from "zod";
import { timeZoneSchema } from "@verseup/core";

export const clientFormSchema = z
  .object({
    avatar: z.string().min(1).nullable(),
    name: z.string().min(1).max(255),
    email: z.email().or(z.literal("")).nullable(),
    timeZone: timeZoneSchema,
    telegram: z.string().max(64).or(z.literal("")).nullable(),
    instagram: z.string().max(64).or(z.literal("")).nullable(),
    whatsapp: z.string().max(64).or(z.literal("")).nullable(),
    offerings: z.array(z.number().int().positive()).min(1)
  })
  .superRefine((values, context) => {
    if (new Set(values.offerings).size !== values.offerings.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["offerings"],
        message: "duplicate-offerings"
      });
    }
  });
