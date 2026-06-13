import { z } from "zod";

export const sessionDtoSchema = z
  .object({
    id: z.number().int().positive(),
    userId: z.number().int().positive(),
    createdAt: z.coerce.date(),
    expiresAt: z.coerce.date(),
    revokedAt: z.coerce.date().nullable(),
    lastUsedAt: z.coerce.date().nullable(),
    ip: z.string().min(1).nullable(),
    userAgent: z.string().min(1).max(1024).nullable()
  })
  .strict();

export type SessionDto = z.infer<typeof sessionDtoSchema>;
