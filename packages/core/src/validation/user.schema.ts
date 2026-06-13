import { z } from "zod";
import { AuthProvider, Currency, LANGUAGE } from "../enums/index.js";
import { appAccessDtoSchema } from "./app-access.schema.js";
import { timeZoneSchema } from "./time-zone.schema.js";
import { workingHourOverridesSchema, workingHoursSchema } from "./working-hour.schema.js";

export const userDtoSchema = z
  .object({
    id: z.number().int().positive(),
    email: z.email(),
    language: z.enum(LANGUAGE),
    currency: z.enum(Currency),
    timeZone: timeZoneSchema,
    bio: z.string().max(10_000).nullable(),
    displayName: z.string().min(1).max(255),
    avatarUrl: z.url().max(100_000).nullable(),
    publicSlug: z.string().min(1).max(255),
    isPublicProfileEnabled: z.boolean(),
    telegram: z.string().min(1).max(64).nullable(),
    instagram: z.string().min(1).max(64).nullable(),
    whatsapp: z.string().min(1).max(64).nullable(),
    threads: z.string().min(1).max(64).nullable(),
    tiktok: z.string().min(1).max(64).nullable(),
    onboardingReferralSource: z.string().min(1).max(255).nullable(),
    paymentInstructions: z.string().max(10_000).nullable(),
    cancellationPolicyHours: z.number().int().nonnegative().nullable(),
    workingHours: workingHoursSchema,
    workingHourOverrides: workingHourOverridesSchema,
    clientRescheduleNoticeHours: z.number().int().nonnegative().nullable(),
    appointmentGapMinutes: z
      .number()
      .int()
      .nonnegative()
      .max(24 * 60),
    authProvider: z.enum(AuthProvider),
    onboardingCompleted: z.boolean(),
    appAccess: appAccessDtoSchema.nullable(),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date()
  })
  .strict();

export type UserDto = z.infer<typeof userDtoSchema>;

export const userUpdateDtoSchema = userDtoSchema
  .omit({
    id: true,
    authProvider: true,
    onboardingCompleted: true,
    appAccess: true,
    createdAt: true,
    updatedAt: true
  })
  .partial()
  .strict();

export type UserUpdateDto = z.infer<typeof userUpdateDtoSchema>;

export const publicUserDtoSchema = userDtoSchema
  .omit({
    email: true,
    workingHours: true,
    workingHourOverrides: true,
    clientRescheduleNoticeHours: true,
    appointmentGapMinutes: true,
    authProvider: true,
    onboardingCompleted: true,
    onboardingReferralSource: true,
    appAccess: true,
    isPublicProfileEnabled: true,
    createdAt: true,
    updatedAt: true
  })
  .extend({
    hasActiveSubscription: z.boolean()
  });

export type PublicUserDto = z.infer<typeof publicUserDtoSchema>;
