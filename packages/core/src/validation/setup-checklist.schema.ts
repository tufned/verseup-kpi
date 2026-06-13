import { z } from "zod";

export const SETUP_CHECKLIST_ACTIONS = [
  "reviewPublicProfile",
  "reviewClientPublicPage",
  "shareClientPublicPage",
  "reviewAppointment",
  "dismissSetupChecklist"
] as const;

export const SETUP_CHECKLIST_ITEM_IDS = [
  "reviewPublicProfile",
  "addGroup",
  "addClient",
  "createAppointment",
  "reviewClientPublicPage",
  "shareClientPublicPage",
  "reviewAppointment"
] as const;

export const setupChecklistActionSchema = z.enum(SETUP_CHECKLIST_ACTIONS);
export type SetupChecklistAction = z.infer<typeof setupChecklistActionSchema>;

export const setupChecklistItemIdSchema = z.enum(SETUP_CHECKLIST_ITEM_IDS);
export type SetupChecklistItemId = z.infer<typeof setupChecklistItemIdSchema>;

export const setupChecklistStateSchema = z
  .object({
    reviewPublicProfile: z.boolean().optional(),
    reviewClientPublicPage: z.boolean().optional(),
    shareClientPublicPage: z.boolean().optional(),
    reviewAppointment: z.boolean().optional(),
    dismissed: z.boolean().optional()
  })
  .strict()
  .catch({});

export type SetupChecklistState = z.infer<typeof setupChecklistStateSchema>;

export const setupChecklistMarkDtoSchema = z
  .object({
    action: setupChecklistActionSchema
  })
  .strict();

export type SetupChecklistMarkDto = z.infer<typeof setupChecklistMarkDtoSchema>;

export const setupChecklistItemDtoSchema = z
  .object({
    id: setupChecklistItemIdSchema,
    done: z.boolean()
  })
  .strict();

export type SetupChecklistItemDto = z.infer<typeof setupChecklistItemDtoSchema>;

export const setupChecklistTargetsDtoSchema = z
  .object({
    userPublicSlug: z.string().min(1),
    groupOfferingId: z.number().int().positive().nullable(),
    groupId: z.number().int().positive().nullable(),
    clientId: z.number().int().positive().nullable(),
    clientPublicToken: z.string().min(1).nullable(),
    appointmentId: z.number().int().positive().nullable()
  })
  .strict();

export type SetupChecklistTargetsDto = z.infer<typeof setupChecklistTargetsDtoSchema>;

export const setupChecklistSummaryDtoSchema = z
  .object({
    items: z.array(setupChecklistItemDtoSchema),
    completedCount: z.number().int().nonnegative(),
    totalCount: z.number().int().nonnegative(),
    dismissed: z.boolean(),
    targets: setupChecklistTargetsDtoSchema
  })
  .strict();

export type SetupChecklistSummaryDto = z.infer<typeof setupChecklistSummaryDtoSchema>;
