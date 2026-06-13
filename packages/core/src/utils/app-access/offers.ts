import {
  APP_ACCESS_ANNUAL_BILLING_PERIOD_DAYS,
  APP_ACCESS_MONTHLY_BILLING_PERIOD_DAYS,
  APP_ACCESS_OFFER_KEYS,
  APP_ACCESS_PRO_ANNUAL_PRICE_CENTS,
  APP_ACCESS_PRO_LIFETIME_MONTHLY_PRICE_CENTS,
  APP_ACCESS_PRO_MONTHLY_PRICE_CENTS,
  APP_ACCESS_PRO_STAFF_SEAT_LIMIT,
  APP_ACCESS_TEAMS_ANNUAL_PRICE_CENTS,
  APP_ACCESS_TEAMS_INCLUDED_STAFF_SEATS,
  APP_ACCESS_TEAMS_LIFETIME_MONTHLY_PRICE_CENTS,
  APP_ACCESS_TEAMS_MONTHLY_PRICE_CENTS,
  DEFAULT_APP_ACCESS_OFFER_KEY,
  type AppAccessOfferKey
} from "./constants.js";
import { UserAppAccessType } from "../../enums/index.js";
import type { AppAccessOfferConfig } from "./types.js";

export const APP_ACCESS_OFFERS = {
  [APP_ACCESS_OFFER_KEYS.ProMonthly]: {
    key: APP_ACCESS_OFFER_KEYS.ProMonthly,
    accessType: UserAppAccessType.Pro,
    staffSeatLimit: APP_ACCESS_PRO_STAFF_SEAT_LIMIT,
    isPublic: true,
    currentPeriodPriceCents: APP_ACCESS_PRO_MONTHLY_PRICE_CENTS,
    currentPeriodDays: APP_ACCESS_MONTHLY_BILLING_PERIOD_DAYS,
    renewalPriceCents: APP_ACCESS_PRO_MONTHLY_PRICE_CENTS,
    renewalPriceAfterPromoCents: null,
    promoDurationDays: null,
    billingPeriodDays: APP_ACCESS_MONTHLY_BILLING_PERIOD_DAYS
  },

  [APP_ACCESS_OFFER_KEYS.ProAnnual]: {
    key: APP_ACCESS_OFFER_KEYS.ProAnnual,
    accessType: UserAppAccessType.Pro,
    staffSeatLimit: APP_ACCESS_PRO_STAFF_SEAT_LIMIT,
    isPublic: true,
    currentPeriodPriceCents: APP_ACCESS_PRO_ANNUAL_PRICE_CENTS,
    currentPeriodDays: APP_ACCESS_ANNUAL_BILLING_PERIOD_DAYS,
    renewalPriceCents: APP_ACCESS_PRO_ANNUAL_PRICE_CENTS,
    renewalPriceAfterPromoCents: null,
    promoDurationDays: null,
    billingPeriodDays: APP_ACCESS_ANNUAL_BILLING_PERIOD_DAYS
  },

  [APP_ACCESS_OFFER_KEYS.TeamsMonthly]: {
    key: APP_ACCESS_OFFER_KEYS.TeamsMonthly,
    accessType: UserAppAccessType.Teams,
    staffSeatLimit: APP_ACCESS_TEAMS_INCLUDED_STAFF_SEATS,
    isPublic: true,
    currentPeriodPriceCents: APP_ACCESS_TEAMS_MONTHLY_PRICE_CENTS,
    currentPeriodDays: APP_ACCESS_MONTHLY_BILLING_PERIOD_DAYS,
    renewalPriceCents: APP_ACCESS_TEAMS_MONTHLY_PRICE_CENTS,
    renewalPriceAfterPromoCents: null,
    promoDurationDays: null,
    billingPeriodDays: APP_ACCESS_MONTHLY_BILLING_PERIOD_DAYS
  },

  [APP_ACCESS_OFFER_KEYS.TeamsAnnual]: {
    key: APP_ACCESS_OFFER_KEYS.TeamsAnnual,
    accessType: UserAppAccessType.Teams,
    staffSeatLimit: APP_ACCESS_TEAMS_INCLUDED_STAFF_SEATS,
    isPublic: true,
    currentPeriodPriceCents: APP_ACCESS_TEAMS_ANNUAL_PRICE_CENTS,
    currentPeriodDays: APP_ACCESS_ANNUAL_BILLING_PERIOD_DAYS,
    renewalPriceCents: APP_ACCESS_TEAMS_ANNUAL_PRICE_CENTS,
    renewalPriceAfterPromoCents: null,
    promoDurationDays: null,
    billingPeriodDays: APP_ACCESS_ANNUAL_BILLING_PERIOD_DAYS
  },

  // Limited-time monthly Pro offer: one free month, then a locked renewal price.
  [APP_ACCESS_OFFER_KEYS.LifetimeDiscount60]: {
    key: APP_ACCESS_OFFER_KEYS.LifetimeDiscount60,
    accessType: UserAppAccessType.Pro,
    staffSeatLimit: APP_ACCESS_PRO_STAFF_SEAT_LIMIT,
    isPublic: true,
    currentPeriodPriceCents: 0,
    currentPeriodDays: APP_ACCESS_MONTHLY_BILLING_PERIOD_DAYS,
    renewalPriceCents: APP_ACCESS_PRO_LIFETIME_MONTHLY_PRICE_CENTS,
    renewalPriceAfterPromoCents: null,
    promoDurationDays: null,
    billingPeriodDays: APP_ACCESS_MONTHLY_BILLING_PERIOD_DAYS
  },

  // Limited-time monthly Teams offer: one free month, then a locked renewal price.
  [APP_ACCESS_OFFER_KEYS.TeamsLifetimeDiscount60]: {
    key: APP_ACCESS_OFFER_KEYS.TeamsLifetimeDiscount60,
    accessType: UserAppAccessType.Teams,
    staffSeatLimit: APP_ACCESS_TEAMS_INCLUDED_STAFF_SEATS,
    isPublic: true,
    currentPeriodPriceCents: 0,
    currentPeriodDays: APP_ACCESS_MONTHLY_BILLING_PERIOD_DAYS,
    renewalPriceCents: APP_ACCESS_TEAMS_LIFETIME_MONTHLY_PRICE_CENTS,
    renewalPriceAfterPromoCents: null,
    promoDurationDays: null,
    billingPeriodDays: APP_ACCESS_MONTHLY_BILLING_PERIOD_DAYS
  }
} as const satisfies Record<AppAccessOfferKey, AppAccessOfferConfig>;

export function getAppAccessOfferConfig(
  offerKey: string | null | undefined
): AppAccessOfferConfig | null {
  if (offerKey && offerKey in APP_ACCESS_OFFERS) {
    return APP_ACCESS_OFFERS[offerKey as AppAccessOfferKey];
  }

  return null;
}

export function getDefaultAppAccessOfferConfig(): AppAccessOfferConfig {
  return APP_ACCESS_OFFERS[DEFAULT_APP_ACCESS_OFFER_KEY];
}
