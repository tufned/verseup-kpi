import type { ClientTokenSearch } from "./client-token-search";

export type CheckoutStep = "details";

export interface CheckoutSearch extends ClientTokenSearch {
  unitsCount?: number;
  step?: CheckoutStep;
}

function parsePositiveInteger(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export function validateCheckoutSearch(
  search: Record<string, unknown> | null | undefined = {}
): CheckoutSearch {
  const safeSearch = search ?? {};
  const step = safeSearch.step;

  return {
    clientToken:
      typeof safeSearch.clientToken === "string" && safeSearch.clientToken.length > 0
        ? safeSearch.clientToken
        : undefined,
    unitsCount: parsePositiveInteger(safeSearch.unitsCount ?? safeSearch.packageCount),
    step: step === "details" ? step : undefined
  };
}
