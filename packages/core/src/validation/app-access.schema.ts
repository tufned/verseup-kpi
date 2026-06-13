import { z } from "zod";
import { UserAppAccessStatus, UserAppAccessType } from "../enums/index.js";

export const appAccessDtoSchema = z
  .object({
    id: z.number().int().positive(),
    status: z.enum(UserAppAccessStatus),
    accessType: z.enum(UserAppAccessType),
    staffSeatLimit: z.number().int().nonnegative().nullable(),
    offerKey: z.string().min(1).max(128).nullable(),
    currentPeriodPriceCents: z.number().int().nonnegative().nullable(),
    renewalPriceCents: z.number().int().nonnegative().nullable(),
    renewalPriceAfterPromoCents: z.number().int().nonnegative().nullable(),
    promoEndsAt: z.coerce.date().nullable(),
    billingPeriodDays: z.number().int().positive(),
    priceLockedAt: z.coerce.date().nullable(),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date().nullable(),
    reminderSentAt: z.coerce.date().nullable(),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date()
  })
  .strict();

export type AppAccessDto = z.infer<typeof appAccessDtoSchema>;

const nullableTrimmedString = (max: number) =>
  z.preprocess(
    (value) => (typeof value === "string" ? value.trim() : value),
    z.string().min(1).max(max).nullable().optional()
  );

export const appAccessRequestDtoSchema = z
  .object({
    offerKey: z.string().min(1).max(128),
    contactEmail: z.preprocess(
      (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
      z.email().nullable().optional()
    ),
    contactTelegram: nullableTrimmedString(64)
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.contactEmail || value.contactTelegram) {
      return;
    }

    ctx.addIssue({
      code: "custom",
      path: ["contactEmail"],
      message: "Either email or Telegram contact is required"
    });
  });

export type AppAccessRequestDto = z.infer<typeof appAccessRequestDtoSchema>;
