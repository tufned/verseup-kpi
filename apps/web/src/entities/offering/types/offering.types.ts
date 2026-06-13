import { OfferingBillingMode, OfferingType, type OfferingDto } from "@verseup/core";

export type PublicOffering = OfferingDto;

export interface SubscriptionPlanFormValue {
  days: number;
  price: string;
}

export interface OfferingFormValues {
  id: number | null;
  title: string;
  description: string;
  type: OfferingType;
  billingMode: OfferingBillingMode;
  isFree: boolean;
  price: string;
  duration: string;
  packages: number[];
  subscriptionPlans: SubscriptionPlanFormValue[];
  isActive: boolean;
  isFeatured: boolean;
}
