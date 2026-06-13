import { z } from "zod";
import { LANGUAGE } from "../enums/language.enum.js";
import { clientOfferingDetailsDtoSchema } from "./client-offering.schema.js";
import { timeZoneSchema } from "./time-zone.schema.js";

const clientOfferingInputSchema = z
  .object({
    offeringId: z.number().int().positive(),
    staffId: z.number().int().positive().nullable().optional()
  })
  .strict();

export const clientLinksInputSchema = z.array(z.url().max(2048));
export const clientLinksSchema = clientLinksInputSchema.default([]);
export const clientLanguageSchema = z.enum(LANGUAGE);

export const clientDtoSchema = z
  .object({
    id: z.number().int().positive(),
    userId: z.number().int().positive(),
    publicToken: z.string().min(1).max(64),
    publicAccessCode: z.string().min(4).max(32),
    isGoogleLinked: z.boolean(),
    avatar: z.string().min(1).nullable(),
    name: z.string().min(1).max(255),
    email: z.email().nullable(),
    language: clientLanguageSchema,
    timeZone: timeZoneSchema,
    note: z.string().max(10_000).nullable(),
    publicNote: z.string().max(20_000).nullable(),
    telegram: z.string().min(1).max(64).nullable(),
    instagram: z.string().min(1).max(64).nullable(),
    whatsapp: z.string().min(1).max(64).nullable(),
    links: clientLinksSchema,
    offerings: z.array(z.number().int().positive()),
    archivedAt: z.coerce.date().nullable(),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date()
  })
  .strict();

export type ClientDto = z.infer<typeof clientDtoSchema>;

export const clientCreateDtoSchema = z
  .object({
    avatar: z.string().min(1).nullable(),
    name: z.string().min(1).max(255),
    email: z.email().nullable(),
    language: clientLanguageSchema.optional(),
    timeZone: timeZoneSchema.optional(),
    note: z.string().max(10_000).nullable(),
    publicNote: z.string().max(20_000).nullable(),
    telegram: z.string().min(1).max(64).nullable(),
    instagram: z.string().min(1).max(64).nullable(),
    whatsapp: z.string().min(1).max(64).nullable(),
    links: clientLinksSchema,
    offerings: z.array(clientOfferingInputSchema).min(1)
  })
  .strict();

export type ClientCreateDto = z.infer<typeof clientCreateDtoSchema>;

export const clientUpdateDtoSchema = clientCreateDtoSchema
  .partial()
  .extend({
    links: clientLinksInputSchema.optional(),
    offerings: z.array(clientOfferingInputSchema).min(1).optional()
  })
  .strict();

export type ClientUpdateDto = z.infer<typeof clientUpdateDtoSchema>;

export const publicOfferingClientRequestDtoSchema = z
  .object({
    avatar: z.string().min(1).nullable(),
    name: z.string().min(1).max(255),
    email: z.email().nullable(),
    telegram: z.string().min(1).max(64).nullable(),
    instagram: z.string().min(1).max(64).nullable(),
    whatsapp: z.string().min(1).max(64).nullable(),
    message: z.string().max(10_000).nullable()
  })
  .strict()
  .superRefine((value, context) => {
    const hasContact =
      value.email !== null ||
      value.telegram !== null ||
      value.instagram !== null ||
      value.whatsapp !== null;

    if (!hasContact) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contacts"],
        message: "At least one contact is required"
      });
    }
  });

export type PublicOfferingClientRequestDto = z.infer<typeof publicOfferingClientRequestDtoSchema>;

export const publicOfferingClientRequestResultDtoSchema = z
  .object({
    clientId: z.number().int().positive()
  })
  .strict();

export type PublicOfferingClientRequestResultDto = z.infer<
  typeof publicOfferingClientRequestResultDtoSchema
>;

export const clientDetailDtoSchema = clientDtoSchema
  .extend({
    clientOfferings: z.array(clientOfferingDetailsDtoSchema)
  })
  .strict();

export type ClientDetailDto = z.infer<typeof clientDetailDtoSchema>;

export const publicClientTutorDtoSchema = z
  .object({
    displayName: z.string().min(1).max(255),
    avatarUrl: z.url().max(100_000).nullable(),
    publicSlug: z.string().min(1).max(255),
    cancellationPolicyHours: z.number().int().nonnegative().nullable(),
    timeZone: timeZoneSchema,
    bio: z.string().max(10_000).nullable()
  })
  .strict();

export type PublicClientTutorDto = z.infer<typeof publicClientTutorDtoSchema>;

export const publicClientGroupStaffDtoSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string().min(1).max(255),
    avatar: z.string().min(1).nullable()
  })
  .strict();

export type PublicClientGroupStaffDto = z.infer<typeof publicClientGroupStaffDtoSchema>;

export const publicClientGroupDtoSchema = z
  .object({
    id: z.number().int().positive(),
    title: z.string().min(1).max(255),
    offeringId: z.number().int().positive().nullable(),
    staff: publicClientGroupStaffDtoSchema.nullable().optional(),
    links: clientLinksSchema,
    members: z.array(
      z
        .object({
          id: z.number().int().positive()
        })
        .strict()
    )
  })
  .strict();

export type PublicClientGroupDto = z.infer<typeof publicClientGroupDtoSchema>;

export const publicClientUpdateDtoSchema = z
  .object({
    language: clientLanguageSchema.optional(),
    timeZone: timeZoneSchema.optional()
  })
  .strict();

export type PublicClientUpdateDto = z.infer<typeof publicClientUpdateDtoSchema>;

export const publicClientAccessCodeDtoSchema = z
  .object({
    accessCode: z.string().min(1).max(64)
  })
  .strict();

export type PublicClientAccessCodeDto = z.infer<typeof publicClientAccessCodeDtoSchema>;

export const publicClientDtoSchema = z
  .object({
    id: z.number().int().positive(),
    publicToken: z.string().min(1).max(64),
    isGoogleLinked: z.boolean(),
    googleIdentity: z
      .object({
        email: z.email(),
        displayName: z.string().min(1).max(255).nullable()
      })
      .strict()
      .nullable(),
    name: z.string().min(1).max(255),
    email: z.email().nullable(),
    language: clientLanguageSchema,
    timeZone: timeZoneSchema,
    publicNote: z.string().max(20_000).nullable(),
    links: clientLinksSchema,
    tutor: publicClientTutorDtoSchema,
    groups: z.array(publicClientGroupDtoSchema),
    clientOfferings: z.array(clientOfferingDetailsDtoSchema)
  })
  .strict();

export type PublicClientDto = z.infer<typeof publicClientDtoSchema>;

export const publicClientAccessDtoSchema = z
  .object({
    exists: z.boolean(),
    isLinked: z.boolean(),
    isAccessGranted: z.boolean(),
    client: z
      .object({
        name: z.string().min(1).max(255),
        email: z.email().nullable(),
        publicToken: z.string().min(1).max(64),
        language: clientLanguageSchema,
        timeZone: timeZoneSchema,
        tutor: publicClientTutorDtoSchema.pick({
          displayName: true,
          avatarUrl: true,
          publicSlug: true
        })
      })
      .strict()
      .nullable()
  })
  .strict();

export type PublicClientAccessDto = z.infer<typeof publicClientAccessDtoSchema>;

export const publicClientCheckoutDtoSchema = z
  .object({
    id: z.number().int().positive(),
    publicToken: z.string().min(1).max(64),
    language: clientLanguageSchema,
    timeZone: timeZoneSchema,
    clientOfferings: z.array(clientOfferingDetailsDtoSchema)
  })
  .strict();

export type PublicClientCheckoutDto = z.infer<typeof publicClientCheckoutDtoSchema>;
