import { getLocale } from "~/paraglide/runtime";

export function formatStaffAmount(amount: number, currency: string): string {
  return new Intl.NumberFormat(getLocale() === "uk" ? "uk-UA" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2
  }).format(amount);
}
