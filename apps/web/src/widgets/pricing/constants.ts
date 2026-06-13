export const PRICING_PLANS = {
  yearly: {
    priceUsd: 13
  },
  monthly: {
    priceUsd: 19
  }
} as const;

export const TEAMS_PRICING_PLANS = {
  yearly: {
    priceUsd: 19
  },
  monthly: {
    priceUsd: 29
  }
} as const;

export type BillingCycle = keyof typeof PRICING_PLANS;

export const formatUsdPrice = (amount: number) => `$${amount}`;

export const PRICING_MESSAGE_VALUES = {
  monthlyPrice: formatUsdPrice(PRICING_PLANS.monthly.priceUsd),
  yearlyPrice: formatUsdPrice(PRICING_PLANS.yearly.priceUsd),
  teamsMonthlyPrice: formatUsdPrice(TEAMS_PRICING_PLANS.monthly.priceUsd),
  teamsYearlyPrice: formatUsdPrice(TEAMS_PRICING_PLANS.yearly.priceUsd)
};

export const ANNUAL_PRICE_USD = PRICING_PLANS.yearly.priceUsd * 12;
