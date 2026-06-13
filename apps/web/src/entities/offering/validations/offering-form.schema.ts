import { OfferingBillingMode, OfferingType } from "@verseup/core";
import { z } from "zod";

function isNonnegativeNumber(value: string): boolean {
  return value.trim().length > 0 && !Number.isNaN(Number(value)) && Number(value) >= 0;
}

export const offeringFormSchema = z
  .object({
    id: z.number().int().positive().nullable(),
    title: z.string().trim().min(1).max(255),
    description: z.string().trim().max(10_000),
    type: z.enum(OfferingType),
    billingMode: z.enum(OfferingBillingMode),
    isFree: z.boolean(),
    price: z.string().trim(),
    duration: z.string().trim(),
    packages: z.array(z.number().int().positive()),
    subscriptionPlans: z.array(
      z
        .object({
          days: z.number().int().positive(),
          price: z.string().trim()
        })
        .strict()
    ),
    isActive: z.boolean(),
    isFeatured: z.boolean()
  })
  .superRefine((values, ctx) => {
    if (values.billingMode === OfferingBillingMode.Package) {
      if (!values.isFree && !isNonnegativeNumber(values.price)) {
        ctx.addIssue({
          code: "custom",
          path: ["price"],
          message: "price-required"
        });
      }

      if (!Number.isInteger(Number(values.duration)) || Number(values.duration) <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["duration"],
          message: "duration-required"
        });
      }

      if (values.packages.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["packages"],
          message: "packages-required"
        });
      }

      return;
    }

    if (values.subscriptionPlans.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["subscriptionPlans"],
        message: "subscription-plans-required"
      });
    }

    const seenDays = new Set<number>();
    values.subscriptionPlans.forEach((plan, index) => {
      if (seenDays.has(plan.days)) {
        ctx.addIssue({
          code: "custom",
          path: ["subscriptionPlans", index, "days"],
          message: "duplicate-plan"
        });
      }

      if (!values.isFree && !isNonnegativeNumber(plan.price)) {
        ctx.addIssue({
          code: "custom",
          path: ["subscriptionPlans", index, "price"],
          message: "price-required"
        });
      }

      seenDays.add(plan.days);
    });
  });
