import { z } from "zod";
import { sessionDtoSchema } from "./session.schema.js";
import { userDtoSchema } from "./user.schema.js";

export const googleIdentitySchema = z
  .object({
    sub: z.string().min(1),
    email: z.email(),
    emailVerified: z.boolean(),
    name: z.string().min(1).nullable(),
    picture: z.string().url().nullable()
  })
  .strict();

export type GoogleIdentity = z.infer<typeof googleIdentitySchema>;

export const accessTokenPayloadSchema = z
  .object({
    sub: z.number().int().positive(),
    sid: z.number().int().positive()
  })
  .strict();

export type AccessTokenPayload = z.infer<typeof accessTokenPayloadSchema>;

export const authSessionDtoSchema = sessionDtoSchema
  .pick({
    id: true,
    createdAt: true,
    expiresAt: true,
    lastUsedAt: true,
    ip: true,
    userAgent: true
  })
  .strict();

export type AuthSessionDto = z.infer<typeof authSessionDtoSchema>;

export const authRefreshDtoSchema = z
  .object({
    accessToken: z.string().min(1),
    tokenType: z.literal("Bearer"),
    expiresIn: z.number().int().positive()
  })
  .strict();

export type AuthRefreshDto = z.infer<typeof authRefreshDtoSchema>;

export const authMeDtoSchema = z
  .object({
    user: userDtoSchema,
    session: authSessionDtoSchema
  })
  .strict();

export type AuthMeDto = z.infer<typeof authMeDtoSchema>;
