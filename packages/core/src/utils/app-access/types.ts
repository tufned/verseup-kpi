import type { UserAppAccessStatus, UserAppAccessType } from "../../enums/index.js";
import type { AppAccessOfferKey } from "./constants.js";

export type AppAccessDateInput = Date | string | null;

export interface AppAccessOfferConfig {
  key: AppAccessOfferKey;
  accessType: UserAppAccessType;
  staffSeatLimit: number;
  isPublic: boolean;
  currentPeriodPriceCents: number;
  currentPeriodDays: number;
  renewalPriceCents: number;
  renewalPriceAfterPromoCents: number | null;
  promoDurationDays: number | null;
  billingPeriodDays: number;
}

export interface AppAccessPricingSnapshotFields {
  offerKey: string | null;
  accessType: UserAppAccessType;
  staffSeatLimit: number | null;
  currentPeriodPriceCents: number | null;
  renewalPriceCents: number | null;
  renewalPriceAfterPromoCents: number | null;
  promoEndsAt: Date | null;
  billingPeriodDays: number;
  priceLockedAt: Date | null;
}

export interface AppAccessSubscriptionSource {
  status: UserAppAccessStatus | `${UserAppAccessStatus}`;
  accessType?: UserAppAccessType | `${UserAppAccessType}`;
  staffSeatLimit?: number | null;
  offerKey: string | null;
  currentPeriodPriceCents: number | null;
  renewalPriceCents: number | null;
  renewalPriceAfterPromoCents: number | null;
  promoEndsAt: AppAccessDateInput;
  billingPeriodDays: number;
  priceLockedAt: AppAccessDateInput;
  startsAt: AppAccessDateInput;
  endsAt: AppAccessDateInput;
}

export interface AppAccessSubscriptionSnapshot {
  status: UserAppAccessStatus | `${UserAppAccessStatus}`;
  accessType: UserAppAccessType | `${UserAppAccessType}`;
  staffSeatLimit: number;
  offerKey: string | null;
  currentPeriodPriceCents: number | null;
  renewalPriceCents: number | null;
  renewalPriceAfterPromoCents: number | null;
  promoEndsAt: Date | null;
  billingPeriodDays: number;
  priceLockedAt: Date | null;
  startsAt: Date | null;
  renewsAt: Date | null;
  daysUntilRenewal: number | null;
  isComplimentaryPeriod: boolean;
}
