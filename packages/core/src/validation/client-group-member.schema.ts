import { z } from "zod";

export const clientGroupMemberDtoSchema = z
  .object({
    id: z.number().int().positive(),
    groupId: z.number().int().positive(),
    clientId: z.number().int().positive(),
    createdAt: z.coerce.date()
  })
  .strict();

export type ClientGroupMemberDto = z.infer<typeof clientGroupMemberDtoSchema>;
