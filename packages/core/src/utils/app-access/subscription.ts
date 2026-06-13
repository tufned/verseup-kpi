import { UserAppAccessStatus, UserAppAccessType } from "../../enums/index.js";
import { APP_ACCESS_MS_PER_DAY } from "./constants.js";
import { APP_ACCESS_STANDARD_PRICING } from "./pricing.js";
import { getAppAccessStaffSeatLimit } from "../user-app-access.js";
import type {
  AppAccessDateInput,
  AppAccessSubscriptionSnapshot,
  AppAccessSubscriptionSource
} from "./types.js";

export function getAppAccessSubscriptionSnapshot(
  appAccess: AppAccessSubscriptionSource | null,
  now = new Date()
): AppAccessSubscriptionSnapshot {
  const status = appAccess?.status ?? UserAppAccessStatus.PaymentRequired;
  const accessType = appAccess?.accessType ?? UserAppAccessType.Pro;
  const startsAt = toDate(appAccess?.startsAt ?? null);
  const renewsAt = toDate(appAccess?.endsAt ?? null);
  const promoEndsAt = toDate(appAccess?.promoEndsAt ?? null);
  const priceLockedAt = toDate(appAccess?.priceLockedAt ?? null);
  const storedRenewalPriceCents =
    appAccess?.renewalPriceCents ?? APP_ACCESS_STANDARD_PRICING.renewalPriceCents;
  const renewalPriceAfterPromoCents = appAccess?.renewalPriceAfterPromoCents ?? null;
  const shouldUsePostPromoPrice =
    Boolean(promoEndsAt && promoEndsAt.getTime() <= now.getTime()) &&
    renewalPriceAfterPromoCents !== null;
  const msUntilRenewal = renewsAt ? renewsAt.getTime() - now.getTime() : null;
  const daysUntilRenewal =
    msUntilRenewal === null ? null : Math.max(0, Math.ceil(msUntilRenewal / APP_ACCESS_MS_PER_DAY));
  const hasFutureRenewal = msUntilRenewal !== null && msUntilRenewal > 0;
  const isComplimentaryPeriod =
    hasFutureRenewal &&
    (status === UserAppAccessStatus.Trialing || status === UserAppAccessStatus.PendingManualReview);

  return {
    status,
    accessType,
    staffSeatLimit: getAppAccessStaffSeatLimit({
      accessType,
      staffSeatLimit: appAccess?.staffSeatLimit ?? null
    }),
    offerKey: appAccess?.offerKey ?? APP_ACCESS_STANDARD_PRICING.offerKey,
    currentPeriodPriceCents:
      appAccess?.currentPeriodPriceCents ??
      (status === UserAppAccessStatus.PaymentRequired
        ? null
        : isComplimentaryPeriod
          ? 0
          : APP_ACCESS_STANDARD_PRICING.renewalPriceCents),
    renewalPriceCents:
      shouldUsePostPromoPrice && renewalPriceAfterPromoCents !== null
        ? renewalPriceAfterPromoCents
        : storedRenewalPriceCents,
    renewalPriceAfterPromoCents: shouldUsePostPromoPrice ? null : renewalPriceAfterPromoCents,
    promoEndsAt,
    billingPeriodDays:
      appAccess?.billingPeriodDays ?? APP_ACCESS_STANDARD_PRICING.billingPeriodDays,
    priceLockedAt,
    startsAt,
    renewsAt,
    daysUntilRenewal,
    isComplimentaryPeriod
  };
}

function toDate(value: AppAccessDateInput): Date | null {
  if (value === null) {
    return null;
  }

  return value instanceof Date ? value : new Date(value);
}
