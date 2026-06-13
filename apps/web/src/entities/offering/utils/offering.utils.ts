import {
  Currency,
  normalizePackageValues,
  parsePackageValues as parsePackageValuesFromCore,
  normalizeSubscriptionPlans,
  SUBSCRIPTION_PLAN_DAY_OPTIONS,
  serializePackageValues as serializePackageValuesFromCore
} from "@verseup/core";
import type { SubscriptionPlanDto } from "@verseup/core";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";

export const PACKAGE_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
export const SUBSCRIPTION_PLAN_OPTIONS = [...SUBSCRIPTION_PLAN_DAY_OPTIONS];
export const SUBSCRIPTION_MONTH_DAYS = 30;
export const parsePackageValues = parsePackageValuesFromCore;
export const serializePackageValues = serializePackageValuesFromCore;
export const normalizeSubscriptionPlanValues = normalizeSubscriptionPlans;

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getSubscriptionPlanMonthFactor(days: number): number {
  return days / SUBSCRIPTION_MONTH_DAYS;
}

export function getSubscriptionPlanTotalFromMonthly(monthlyPrice: number, days: number): number {
  return roundCurrency(monthlyPrice * getSubscriptionPlanMonthFactor(days));
}

export function getSubscriptionPlanMonthlyPrice(totalPrice: number, days: number): number {
  return roundCurrency(totalPrice / getSubscriptionPlanMonthFactor(days));
}

export function formatSubscriptionMonthlyRate(
  price: number,
  currency: Currency = Currency.UAH
): string {
  return m.common_subscription_monthly_rate({ price: formatPrice(price, currency) });
}

export function formatSubscriptionPriceInput(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, "");
}

export function formatPrice(price: number, currency: Currency = Currency.UAH): string {
  if (price === 0) {
    return m.common_free();
  }

  return new Intl.NumberFormat(getLocale() === "uk" ? "uk-UA" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
    maximumFractionDigits: 2
  }).format(price);
}

export function getPackageSummary(offering: { packages: string }): string {
  return parsePackageValuesFromCore(normalizePackageValues(offering.packages) ?? "").join(" / ");
}

export function getSubscriptionPlanSummary(offering: {
  subscriptionPlans: SubscriptionPlanDto[];
}): string {
  return normalizeSubscriptionPlans(offering.subscriptionPlans)
    .map((plan) => formatSubscriptionPlanDays(plan.days))
    .join(" / ");
}

export function formatSubscriptionPlanDays(days: number): string {
  if (days > 0 && days < SUBSCRIPTION_MONTH_DAYS && days % 7 === 0) {
    const weeks = days / 7;

    return weeks === 1
      ? m.common_subscription_week_one({ count: weeks })
      : m.common_subscription_week_other({ count: weeks });
  }

  if (days % SUBSCRIPTION_MONTH_DAYS === 0) {
    const months = days / SUBSCRIPTION_MONTH_DAYS;

    if (months === 1) {
      return m.common_subscription_month_one({ count: months });
    }

    if (isFewPluralForm(months)) {
      return m.common_subscription_month_few({ count: months });
    }

    return m.common_subscription_month_many({ count: months });
  }

  return days === 1
    ? m.common_subscription_day_one({ count: days })
    : m.common_subscription_day_other({ count: days });
}

function isFewPluralForm(value: number): boolean {
  const lastDigit = value % 10;
  const lastTwoDigits = value % 100;

  return lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14);
}
