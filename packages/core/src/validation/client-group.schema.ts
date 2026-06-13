import { z } from "zod";
import { clientDtoSchema, clientLinksInputSchema, clientLinksSchema } from "./client.schema.js";

export const clientGroupDtoSchema = z
  .object({
    id: z.number().int().positive(),
    userId: z.number().int().positive(),
    staffId: z.number().int().positive().nullable(),
    title: z.string().min(1).max(255),
    note: z.string().max(10_000).nullable(),
    offeringId: z.number().int().positive().nullable(),
    links: clientLinksSchema,
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date()
  })
  .strict();

export type ClientGroupDto = z.infer<typeof clientGroupDtoSchema>;

export const clientGroupCreateDtoSchema = z
  .object({
    title: z.string().min(1).max(255),
    note: z.string().max(10_000).nullable(),
    offeringId: z.number().int().positive(),
    staffId: z.number().int().positive().nullable().optional(),
    links: clientLinksSchema
  })
  .strict();

export type ClientGroupCreateDto = z.infer<typeof clientGroupCreateDtoSchema>;

export const clientGroupUpdateDtoSchema = clientGroupCreateDtoSchema
  .partial()
  .extend({
    links: clientLinksInputSchema.optional()
  })
  .strict();

export type ClientGroupUpdateDto = z.infer<typeof clientGroupUpdateDtoSchema>;

export const clientGroupStaffDtoSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string().min(1).max(255),
    avatar: z.string().min(1).nullable()
  })
  .strict();

export type ClientGroupStaffDto = z.infer<typeof clientGroupStaffDtoSchema>;

export const clientGroupWithMembersDtoSchema = clientGroupDtoSchema
  .extend({
    members: z.array(clientDtoSchema),
    staff: clientGroupStaffDtoSchema.nullable().optional()
  })
  .strict();

export type ClientGroupWithMembersDto = z.infer<typeof clientGroupWithMembersDtoSchema>;

export const clientGroupMemberCreateDtoSchema = z
  .object({
    clientId: z.number().int().positive()
  })
  .strict();

export type ClientGroupMemberCreateDto = z.infer<typeof clientGroupMemberCreateDtoSchema>;
