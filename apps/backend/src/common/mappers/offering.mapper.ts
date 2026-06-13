import {
  Currency,
  OfferingBillingMode,
  OfferingType,
  offeringMapper,
  subscriptionPlansSchema,
  type OfferingDto,
  type SubscriptionPlanDto
} from "@verseup/core";
import type { Offering } from "generated/prisma/client";

export function parseSubscriptionPlans(value: unknown): SubscriptionPlanDto[] {
  const parsed = subscriptionPlansSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

const offeringMapperExtend = {
  ...offeringMapper,

  toDTO(offering: Offering): OfferingDto {
    return offeringMapper.toDTO({
      ...offering,
      type: offering.type as OfferingType,
      billingMode: offering.billingMode as OfferingBillingMode,
      currency: offering.currency as Currency,
      subscriptionPlans: parseSubscriptionPlans(offering.subscriptionPlans)
    });
  }
};

export default offeringMapperExtend;
