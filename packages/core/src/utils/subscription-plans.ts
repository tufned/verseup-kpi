export interface SubscriptionPlan {
  days: number;
  price: number;
}

export const SUBSCRIPTION_PLAN_DAY_OPTIONS = [30, 60, 90, 120, 150, 180, 270, 360] as const;

export function normalizeSubscriptionPlans(plans: SubscriptionPlan[]): SubscriptionPlan[] {
  const byDays = new Map<number, SubscriptionPlan>();

  for (const plan of plans) {
    if (!Number.isInteger(plan.days) || plan.days <= 0) {
      continue;
    }

    if (!Number.isFinite(plan.price) || plan.price < 0) {
      continue;
    }

    byDays.set(plan.days, {
      days: plan.days,
      price: plan.price
    });
  }

  return [...byDays.values()].sort((left, right) => left.days - right.days);
}

export function getSubscriptionDisplayPrice(plans: SubscriptionPlan[]): number {
  const normalizedPlans = normalizeSubscriptionPlans(plans);

  if (normalizedPlans.length === 0) {
    return 0;
  }

  return Math.min(...normalizedPlans.map((plan) => plan.price));
}
