import {
  APP_ACCESS_ANNUAL_BILLING_PERIOD_DAYS,
  APP_ACCESS_MONTHLY_BILLING_PERIOD_DAYS,
  APP_ACCESS_MS_PER_DAY,
  APP_ACCESS_PRO_STAFF_SEAT_LIMIT,
  APP_ACCESS_STANDARD_MONTHLY_PRICE_CENTS
} from "./constants.js";
import { UserAppAccessType } from "../../enums/index.js";
import type { AppAccessOfferConfig, AppAccessPricingSnapshotFields } from "./types.js";

export const APP_ACCESS_STANDARD_PRICING = {
  offerKey: null,
  accessType: UserAppAccessType.Pro,
  staffSeatLimit: APP_ACCESS_PRO_STAFF_SEAT_LIMIT,
  currentPeriodPriceCents: null,
  renewalPriceCents: APP_ACCESS_STANDARD_MONTHLY_PRICE_CENTS,
  renewalPriceAfterPromoCents: null,
  promoEndsAt: null,
  billingPeriodDays: APP_ACCESS_MONTHLY_BILLING_PERIOD_DAYS,
  priceLockedAt: null
} as const satisfies AppAccessPricingSnapshotFields;

export function buildAppAccessPricingSnapshot(
  offer: AppAccessOfferConfig,
  priceLockedAt = new Date()
): AppAccessPricingSnapshotFields {
  return {
    offerKey: offer.key,
    accessType: offer.accessType,
    staffSeatLimit: offer.staffSeatLimit,
    currentPeriodPriceCents: offer.currentPeriodPriceCents,
    renewalPriceCents: offer.renewalPriceCents,
    renewalPriceAfterPromoCents: offer.renewalPriceAfterPromoCents,
    promoEndsAt: offer.promoDurationDays ? addDays(priceLockedAt, offer.promoDurationDays) : null,
    billingPeriodDays: offer.billingPeriodDays,
    priceLockedAt
  };
}

export function getAppAccessOfferMonthlyEquivalentPriceCents(
  offer: Pick<AppAccessOfferConfig, "renewalPriceCents" | "billingPeriodDays">
): number {
  if (offer.billingPeriodDays >= APP_ACCESS_ANNUAL_BILLING_PERIOD_DAYS) {
    return Math.round(offer.renewalPriceCents / 12);
  }

  return offer.renewalPriceCents;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * APP_ACCESS_MS_PER_DAY);
}
