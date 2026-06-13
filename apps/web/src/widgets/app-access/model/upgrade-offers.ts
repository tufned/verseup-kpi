import { APP_ACCESS_OFFER_KEYS, type AppAccessOfferKey } from "@verseup/core";
import type { BillingCycle, PricingPlanKey } from "~/widgets/pricing/PricingPage";

const UPGRADE_OFFER_KEYS = {
  pro: {
    monthly: APP_ACCESS_OFFER_KEYS.ProMonthly,
    yearly: APP_ACCESS_OFFER_KEYS.ProAnnual
  },
  teams: {
    monthly: APP_ACCESS_OFFER_KEYS.TeamsMonthly,
    yearly: APP_ACCESS_OFFER_KEYS.TeamsAnnual
  }
} as const satisfies Record<PricingPlanKey, Record<BillingCycle, AppAccessOfferKey>>;

export function getUpgradeOfferKey(
  plan: PricingPlanKey,
  billingCycle: BillingCycle
): AppAccessOfferKey {
  return UPGRADE_OFFER_KEYS[plan][billingCycle];
}
