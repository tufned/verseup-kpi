import { z } from "zod";
import { LANGUAGE } from "../enums/language.enum.js";
import { OfferingBillingMode } from "../enums/offering-billing-mode.enum.js";
import { OfferingType } from "../enums/offering-type.enum.js";
import { StaffCompensationMode } from "../enums/staff-compensation-mode.enum.js";
import { StaffEarningStatus } from "../enums/staff-earning-status.enum.js";
import { clientLinksInputSchema, clientLinksSchema } from "./client.schema.js";
import { timeZoneSchema } from "./time-zone.schema.js";
import { workingHourOverridesSchema, workingHoursSchema } from "./working-hour.schema.js";

const staffAvatarSchema = z.string().min(1).nullable();
const staffNameSchema = z.string().min(1).max(255);
const staffEmailSchema = z.email().max(255).nullable();
const staffContactSchema = z.string().min(1).max(64).nullable();
const staffCommissionPercentSchema = z.number().min(0).max(100);
const staffUnitRateSchema = z.number().nonnegative().max(1_000_000);
const staffAdminNoteSchema = z.string().max(10_000).nullable();

export const staffCompensationModeSchema = z.enum(StaffCompensationMode);

export const staffDtoSchema = z
  .object({
    id: z.number().int().positive(),
    userId: z.number().int().positive(),
    avatar: staffAvatarSchema,
    name: staffNameSchema,
    email: staffEmailSchema,
    telegram: staffContactSchema,
    instagram: staffContactSchema,
    whatsapp: staffContactSchema,
    adminNote: staffAdminNoteSchema,
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date()
  })
  .strict();

export type StaffDto = z.infer<typeof staffDtoSchema>;

export const staffCreateDtoSchema = z
  .object({
    avatar: staffAvatarSchema,
    name: staffNameSchema,
    email: staffEmailSchema,
    telegram: staffContactSchema,
    instagram: staffContactSchema,
    whatsapp: staffContactSchema,
    adminNote: staffAdminNoteSchema
  })
  .strict();

export type StaffCreateDto = z.infer<typeof staffCreateDtoSchema>;

export const staffUpdateDtoSchema = staffCreateDtoSchema.partial().strict();

export type StaffUpdateDto = z.infer<typeof staffUpdateDtoSchema>;

export const staffEarningStatusSchema = z.enum(StaffEarningStatus);

export const staffEarningDtoSchema = z
  .object({
    id: z.number().int().positive(),
    staffId: z.number().int().positive(),
    clientOfferingId: z.number().int().positive().nullable(),
    clientName: z.string().min(1).max(255).nullable(),
    offeringTitle: z.string().min(1).max(255).nullable(),
    unitsCount: z.number().int(),
    compensationMode: staffCompensationModeSchema,
    commissionPercent: staffCommissionPercentSchema.nullable(),
    unitRate: staffUnitRateSchema.nullable(),
    amount: z.number().nonnegative(),
    currency: z.string().min(1).max(8),
    note: z.string().max(255).nullable(),
    status: staffEarningStatusSchema,
    paidAt: z.coerce.date().nullable(),
    createdAt: z.coerce.date()
  })
  .strict();

export type StaffEarningDto = z.infer<typeof staffEarningDtoSchema>;

export const staffEarningCreateDtoSchema = z
  .object({
    amount: z.number().positive(),
    note: z.string().min(1).max(255).nullable()
  })
  .strict();

export type StaffEarningCreateDto = z.infer<typeof staffEarningCreateDtoSchema>;

export const staffEarningsSummaryDtoSchema = z
  .object({
    currency: z.string().min(1).max(8),
    accruedAmount: z.number().nonnegative(),
    paidAmount: z.number().nonnegative()
  })
  .strict();

export type StaffEarningsSummaryDto = z.infer<typeof staffEarningsSummaryDtoSchema>;

export const publicStaffPayrollDtoSchema = z
  .object({
    summary: staffEarningsSummaryDtoSchema,
    earnings: z.array(staffEarningDtoSchema)
  })
  .strict();

export type PublicStaffPayrollDto = z.infer<typeof publicStaffPayrollDtoSchema>;

export const staffAssignmentKindSchema = z.enum(["clientOffering", "group"]);

export type StaffAssignmentKind = z.infer<typeof staffAssignmentKindSchema>;

export const staffAssignmentMemberSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string().min(1).max(255),
    avatar: z.string().min(1).nullable()
  })
  .strict();

export type StaffAssignmentMember = z.infer<typeof staffAssignmentMemberSchema>;

export const staffAssignmentDtoSchema = z
  .object({
    kind: staffAssignmentKindSchema,
    id: z.number().int().positive(),
    title: z.string().min(1).max(255),
    subtitle: z.string().min(1).max(255),
    members: z.array(staffAssignmentMemberSchema)
  })
  .strict();

export type StaffAssignmentDto = z.infer<typeof staffAssignmentDtoSchema>;

export const staffAssignableTargetDtoSchema = staffAssignmentDtoSchema
  .extend({
    offeringId: z.number().int().positive().nullable(),
    assignedStaffId: z.number().int().positive().nullable(),
    assignedStaff: staffAssignmentMemberSchema.nullable()
  })
  .strict();

export type StaffAssignableTargetDto = z.infer<typeof staffAssignableTargetDtoSchema>;

export const staffAssignmentMutationDtoSchema = z
  .object({
    kind: staffAssignmentKindSchema,
    id: z.number().int().positive()
  })
  .strict();

export type StaffAssignmentMutationDto = z.infer<typeof staffAssignmentMutationDtoSchema>;

export const staffListItemDtoSchema = staffDtoSchema
  .extend({
    clientsCount: z.number().int().nonnegative(),
    pendingAmount: z.number().nonnegative(),
    currency: z.string().min(1).max(8)
  })
  .strict();

export type StaffListItemDto = z.infer<typeof staffListItemDtoSchema>;

export const staffOfferingRateDtoSchema = z
  .object({
    offeringId: z.number().int().positive(),
    offeringTitle: z.string().min(1).max(255),
    currency: z.string().min(1).max(8),
    mode: staffCompensationModeSchema,
    value: staffUnitRateSchema
  })
  .strict();

export type StaffOfferingRateDto = z.infer<typeof staffOfferingRateDtoSchema>;

export const staffOfferingRateUpdateDtoSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal(StaffCompensationMode.Percent), value: staffCommissionPercentSchema }),
  z.object({ mode: z.literal(StaffCompensationMode.Fixed), value: staffUnitRateSchema })
]);

export type StaffOfferingRateUpdateDto = z.infer<typeof staffOfferingRateUpdateDtoSchema>;

export const staffDetailDtoSchema = staffDtoSchema
  .extend({
    publicToken: z.string().min(1).max(64),
    publicAccessCode: z.string().min(1).max(64),
    assignments: z.array(staffAssignmentDtoSchema),
    compensations: z.array(staffOfferingRateDtoSchema),
    earningsSummary: staffEarningsSummaryDtoSchema
  })
  .strict();

export type StaffDetailDto = z.infer<typeof staffDetailDtoSchema>;

export const staffEarningsMarkPaidDtoSchema = z
  .object({
    earningIds: z.array(z.number().int().positive()).min(1)
  })
  .strict();

export type StaffEarningsMarkPaidDto = z.infer<typeof staffEarningsMarkPaidDtoSchema>;

// --- Public staff portal (unique-link, staff-facing) ---

export const staffLanguageSchema = z.enum(LANGUAGE);

export const publicStaffOwnerDtoSchema = z
  .object({
    displayName: z.string().min(1).max(255),
    avatarUrl: z.url().max(100_000).nullable(),
    publicSlug: z.string().min(1).max(255),
    cancellationPolicyHours: z.number().int().nonnegative().nullable(),
    timeZone: timeZoneSchema
  })
  .strict();

export type PublicStaffOwnerDto = z.infer<typeof publicStaffOwnerDtoSchema>;

const publicStaffMemberSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string().min(1).max(255),
    avatar: z.string().min(1).nullable()
  })
  .strict();

export const publicStaffGroupDtoSchema = z
  .object({
    id: z.number().int().positive(),
    title: z.string().min(1).max(255),
    offeringId: z.number().int().positive().nullable(),
    links: clientLinksSchema,
    members: z.array(publicStaffMemberSchema)
  })
  .strict();

export type PublicStaffGroupDto = z.infer<typeof publicStaffGroupDtoSchema>;

export const publicStaffOfferingDtoSchema = z
  .object({
    id: z.number().int().positive(),
    title: z.string().min(1).max(255),
    type: z.enum(OfferingType),
    billingMode: z.enum(OfferingBillingMode),
    duration: z.number().int().positive().nullable(),
    isActive: z.boolean(),
    clients: z.array(publicStaffMemberSchema),
    groups: z.array(publicStaffGroupDtoSchema)
  })
  .strict();

export type PublicStaffOfferingDto = z.infer<typeof publicStaffOfferingDtoSchema>;

export const publicStaffGoogleIdentityDtoSchema = z
  .object({
    email: z.email(),
    displayName: z.string().min(1).max(255).nullable()
  })
  .strict();

export type PublicStaffGoogleIdentityDto = z.infer<typeof publicStaffGoogleIdentityDtoSchema>;

export const publicStaffDtoSchema = z
  .object({
    id: z.number().int().positive(),
    publicToken: z.string().min(1).max(64),
    name: staffNameSchema,
    avatar: staffAvatarSchema,
    email: staffEmailSchema,
    language: staffLanguageSchema,
    timeZone: timeZoneSchema,
    workingHours: workingHoursSchema,
    workingHourOverrides: workingHourOverridesSchema,
    isGoogleLinked: z.boolean(),
    googleIdentity: publicStaffGoogleIdentityDtoSchema.nullable(),
    owner: publicStaffOwnerDtoSchema,
    offerings: z.array(publicStaffOfferingDtoSchema),
    compensations: z.array(staffOfferingRateDtoSchema)
  })
  .strict();

export type PublicStaffDto = z.infer<typeof publicStaffDtoSchema>;

export const publicStaffAccessDtoSchema = z
  .object({
    exists: z.boolean(),
    isLinked: z.boolean(),
    isAccessGranted: z.boolean(),
    staff: z
      .object({
        name: staffNameSchema,
        publicToken: z.string().min(1).max(64),
        language: staffLanguageSchema,
        timeZone: timeZoneSchema,
        owner: publicStaffOwnerDtoSchema.pick({
          displayName: true,
          avatarUrl: true,
          publicSlug: true
        })
      })
      .strict()
      .nullable()
  })
  .strict();

export type PublicStaffAccessDto = z.infer<typeof publicStaffAccessDtoSchema>;

export const publicStaffAccessCodeDtoSchema = z
  .object({
    accessCode: z.string().min(1).max(64)
  })
  .strict();

export type PublicStaffAccessCodeDto = z.infer<typeof publicStaffAccessCodeDtoSchema>;

export const publicStaffUpdateDtoSchema = z
  .object({
    name: staffNameSchema.optional(),
    avatar: staffAvatarSchema.optional(),
    language: staffLanguageSchema.optional(),
    timeZone: timeZoneSchema.optional(),
    workingHours: workingHoursSchema.optional(),
    workingHourOverrides: workingHourOverridesSchema.optional()
  })
  .strict();

export type PublicStaffUpdateDto = z.infer<typeof publicStaffUpdateDtoSchema>;

export const publicStaffClientCreateDtoSchema = z
  .object({
    name: z.string().min(1).max(255),
    avatar: z.string().min(1).nullable(),
    email: z.email().nullable(),
    offeringId: z.number().int().positive()
  })
  .strict();

export type PublicStaffClientCreateDto = z.infer<typeof publicStaffClientCreateDtoSchema>;

export const publicStaffClientUpdateDtoSchema = z
  .object({
    name: z.string().min(1).max(255).optional(),
    avatar: z.string().min(1).nullable().optional(),
    email: z.email().nullable().optional(),
    timeZone: timeZoneSchema.optional(),
    note: z.string().max(10_000).nullable().optional(),
    publicNote: z.string().max(10_000).nullable().optional(),
    telegram: z.string().min(1).max(64).nullable().optional(),
    instagram: z.string().min(1).max(64).nullable().optional(),
    whatsapp: z.string().min(1).max(64).nullable().optional(),
    links: clientLinksInputSchema.optional(),
    offerings: z.array(z.number().int().positive()).min(1).optional(),
    groupSelections: z
      .array(
        z
          .object({
            offeringId: z.number().int().positive(),
            groupId: z.number().int().positive().nullable()
          })
          .strict()
      )
      .optional()
  })
  .strict();

export type PublicStaffClientUpdateDto = z.infer<typeof publicStaffClientUpdateDtoSchema>;

export const publicStaffGroupCreateDtoSchema = z
  .object({
    title: z.string().min(1).max(255),
    offeringId: z.number().int().positive(),
    links: clientLinksInputSchema,
    memberIds: z.array(z.number().int().positive()).optional()
  })
  .strict();

export type PublicStaffGroupCreateDto = z.infer<typeof publicStaffGroupCreateDtoSchema>;

export const publicStaffGroupUpdateDtoSchema = z
  .object({
    title: z.string().min(1).max(255).optional(),
    note: z.string().max(10_000).nullable().optional(),
    offeringId: z.number().int().positive().optional(),
    links: clientLinksInputSchema.optional(),
    memberIds: z.array(z.number().int().positive()).optional()
  })
  .strict();

export type PublicStaffGroupUpdateDto = z.infer<typeof publicStaffGroupUpdateDtoSchema>;
