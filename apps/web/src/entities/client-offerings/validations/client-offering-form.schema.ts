import { Currency } from "@verseup/core";
import { z } from "zod";

export const clientOfferingFormSchema = z.object({
  customCurrency: z.enum(Currency),
  customPrice: z
    .string()
    .trim()
    .refine((value) => value.length === 0 || (!Number.isNaN(Number(value)) && Number(value) >= 0), {
      message: "Invalid price"
    }),
  customPackages: z.array(z.number().int().positive()),
  customSubscriptionPlans: z.array(
    z.object({
      days: z.number().int().positive(),
      price: z
        .string()
        .trim()
        .min(1)
        .refine((value) => !Number.isNaN(Number(value)) && Number(value) >= 0)
    })
  ),
  customPaymentInstructions: z.string().max(10_000)
});

export const clientOfferingAddAppointmentsFormSchema = z.object({
  operation: z.enum(["add", "subtract"]),
  unitsCount: z
    .string()
    .trim()
    .min(1)
    .refine((value) => Number.isInteger(Number(value)) && Number(value) > 0)
});
