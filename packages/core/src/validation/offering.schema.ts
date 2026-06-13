import { z } from "zod";
import { Currency, OfferingBillingMode, OfferingType } from "../enums/index.js";
import { normalizeSubscriptionPlans } from "../utils/subscription-plans.js";

export const packageValuesSchema = z
  .string()
  .min(1)
  .regex(/^\d+(,\d+)*$/);

export const subscriptionPlanSchema = z
  .object({
    days: z.number().int().positive(),
    price: z.number().nonnegative()
  })
  .strict();

export const subscriptionPlansSchema = z.array(subscriptionPlanSchema).superRefine((plans, ctx) => {
  const seenDays = new Set<number>();

  for (const [index, plan] of plans.entries()) {
    if (seenDays.has(plan.days)) {
      ctx.addIssue({
        code: "custom",
        path: [index, "days"],
        message: "Subscription plan days must be unique"
      });
      continue;
    }

    seenDays.add(plan.days);
  }
});

export type SubscriptionPlanDto = z.infer<typeof subscriptionPlanSchema>;

function validateOfferingBillingFields(
  value: {
    billingMode: OfferingBillingMode;
    duration: number | null;
    packages: string;
    subscriptionPlans: SubscriptionPlanDto[];
  },
  ctx: z.RefinementCtx
) {
  if (value.billingMode === OfferingBillingMode.Package) {
    if (value.duration === null) {
      ctx.addIssue({
        code: "custom",
        path: ["duration"],
        message: "Package offerings require a duration"
      });
    }

    return;
  }

  if (value.subscriptionPlans.length === 0) {
    ctx.addIssue({
      code: "custom",
      path: ["subscriptionPlans"],
      message: "Subscription offerings require at least one plan"
    });
  }
}

function normalizePlans(plans: SubscriptionPlanDto[]): SubscriptionPlanDto[] {
  return normalizeSubscriptionPlans(plans);
}

export const offeringDtoFieldsSchema = z
  .object({
    id: z.number().int().positive(),
    userId: z.number().int().positive(),
    title: z.string().min(1).max(255),
    description: z.string().max(10_000),
    type: z.enum(OfferingType),
    billingMode: z.enum(OfferingBillingMode),
    currency: z.enum(Currency),
    price: z.number().nonnegative(),
    duration: z.number().int().positive().nullable(),
    packages: packageValuesSchema,
    subscriptionPlans: subscriptionPlansSchema.transform(normalizePlans),
    isActive: z.boolean(),
    isFeatured: z.boolean(),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date()
  })
  .strict();

export const offeringDtoSchema = offeringDtoFieldsSchema.superRefine(validateOfferingBillingFields);

export type OfferingDto = z.infer<typeof offeringDtoSchema>;

const offeringCreateFieldsSchema = z
  .object({
    title: z.string().min(1).max(255),
    description: z.string().max(10_000),
    type: z.enum(OfferingType),
    billingMode: z.enum(OfferingBillingMode),
    price: z.number().nonnegative(),
    duration: z.number().int().positive().nullable(),
    packages: packageValuesSchema,
    subscriptionPlans: subscriptionPlansSchema.transform(normalizePlans),
    isActive: z.boolean(),
    isFeatured: z.boolean().default(false)
  })
  .strict();

export const offeringCreateDtoSchema = offeringCreateFieldsSchema.superRefine(
  validateOfferingBillingFields
);

export type OfferingCreateDto = z.infer<typeof offeringCreateDtoSchema>;

export const offeringUpdateDtoSchema = offeringCreateFieldsSchema
  .omit({ type: true })
  .partial()
  .strict();

export type OfferingUpdateDto = z.infer<typeof offeringUpdateDtoSchema>;
