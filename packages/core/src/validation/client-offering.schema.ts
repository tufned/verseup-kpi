import { z } from "zod";
import { Currency } from "../enums/index.js";
import {
  offeringDtoFieldsSchema,
  packageValuesSchema,
  subscriptionPlansSchema
} from "./offering.schema.js";

export const clientOfferingDtoSchema = z
  .object({
    id: z.number().int().positive(),
    clientId: z.number().int().positive(),
    staffId: z.number().int().positive().nullable(),
    customCurrency: z.enum(Currency).nullable(),
    customPrice: z.number().nonnegative().nullable(),
    customPackages: packageValuesSchema.nullable(),
    customSubscriptionPlans: subscriptionPlansSchema.nullable(),
    customPaymentInstructions: z.string().max(10_000).nullable(),
    offeringId: z.number().int().positive(),
    balance: z.number().int(),
    isActive: z.boolean(),
    subscriptionLastDebitedAt: z.coerce.date().nullable(),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date()
  })
  .strict();

export type ClientOfferingDto = z.infer<typeof clientOfferingDtoSchema>;

export const clientOfferingCreateDtoSchema = clientOfferingDtoSchema
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true
  })
  .strict();

export type ClientOfferingCreateDto = z.infer<typeof clientOfferingCreateDtoSchema>;

export const clientOfferingUpdateDtoSchema = clientOfferingCreateDtoSchema.partial().strict();

export type ClientOfferingUpdateDto = z.infer<typeof clientOfferingUpdateDtoSchema>;

export const clientOfferingCustomizeDtoSchema = z
  .object({
    customCurrency: z.enum(Currency).nullable(),
    customPrice: z.number().nonnegative().nullable(),
    customPackages: packageValuesSchema.nullable(),
    customSubscriptionPlans: subscriptionPlansSchema.nullable(),
    customPaymentInstructions: z.string().max(10_000).nullable()
  })
  .strict();

export type ClientOfferingCustomizeDto = z.infer<typeof clientOfferingCustomizeDtoSchema>;

export const clientOfferingUnitsOperationSchema = z.enum(["add", "subtract"]);

export type ClientOfferingUnitsOperation = z.infer<typeof clientOfferingUnitsOperationSchema>;

export const clientOfferingAddUnitsDtoSchema = z
  .object({
    unitsCount: z.number().int().positive(),
    operation: clientOfferingUnitsOperationSchema.optional().default("add")
  })
  .strict();

export interface ClientOfferingAddUnitsDto {
  unitsCount: number;
  operation?: ClientOfferingUnitsOperation;
}

export const clientOfferingAddAppointmentsDtoSchema = clientOfferingAddUnitsDtoSchema.transform(
  (value) => ({
    unitsCount: value.unitsCount,
    operation: value.operation
  })
);

export type ClientOfferingAddAppointmentsDto = ClientOfferingAddUnitsDto;

export const clientOfferingStaffDtoSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string().min(1).max(255),
    avatar: z.string().min(1).nullable()
  })
  .strict();

export type ClientOfferingStaffDto = z.infer<typeof clientOfferingStaffDtoSchema>;

export const clientOfferingDetailsDtoSchema = clientOfferingDtoSchema
  .extend({
    offering: offeringDtoFieldsSchema.pick({
      id: true,
      title: true,
      description: true,
      price: true,
      duration: true,
      type: true,
      billingMode: true,
      currency: true,
      packages: true,
      subscriptionPlans: true
    }),
    staff: clientOfferingStaffDtoSchema.nullable()
  })
  .strict();

export type ClientOfferingDetailsDto = z.infer<typeof clientOfferingDetailsDtoSchema>;
