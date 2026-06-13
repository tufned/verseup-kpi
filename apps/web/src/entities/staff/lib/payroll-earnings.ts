import { StaffEarningStatus, type StaffEarningDto } from "@verseup/core";
import { getLocale } from "~/paraglide/runtime";
import { formatStaffAmount } from "./format-amount";

export interface StaffAmountTotal {
  amount: number;
  currency: string;
}

export function getStaffEarningMonthKey(value: Date | string | number): string {
  const date = value instanceof Date ? value : new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

export function getCurrentStaffPayrollMonthKey(): string {
  return getStaffEarningMonthKey(new Date());
}

function monthKeyToDate(monthKey: string): Date {
  const [year = "0", month = "1"] = monthKey.split("-");
  return new Date(Number(year), Number(month) - 1, 1);
}

export function formatStaffPayrollMonth(monthKey: string): string {
  return new Intl.DateTimeFormat(getLocale() === "uk" ? "uk-UA" : "en-US", {
    month: "long",
    year: "numeric"
  }).format(monthKeyToDate(monthKey));
}

export function buildStaffPayrollMonthOptions(
  earnings: StaffEarningDto[],
  selectedMonth: string
): string[] {
  const months = new Set<string>([getCurrentStaffPayrollMonthKey(), selectedMonth]);

  for (const earning of earnings) {
    months.add(getStaffEarningMonthKey(earning.createdAt));
  }

  return [...months].sort((left, right) => right.localeCompare(left));
}

export function filterStaffEarningsByMonth(
  earnings: StaffEarningDto[],
  monthKey: string
): StaffEarningDto[] {
  return earnings.filter((earning) => getStaffEarningMonthKey(earning.createdAt) === monthKey);
}

export function getStaffEarningTotals(
  earnings: StaffEarningDto[],
  status: StaffEarningStatus,
  preferredCurrency: string
): StaffAmountTotal[] {
  const totals = new Map<string, number>();

  for (const earning of earnings) {
    if (earning.status !== status) {
      continue;
    }

    totals.set(earning.currency, (totals.get(earning.currency) ?? 0) + earning.amount);
  }

  return [...totals.entries()]
    .filter(([, amount]) => amount > 0)
    .map(([currency, amount]) => ({ amount, currency }))
    .sort((left, right) => {
      if (left.currency === preferredCurrency) return -1;
      if (right.currency === preferredCurrency) return 1;
      return left.currency.localeCompare(right.currency);
    });
}

export function formatStaffAmountTotals(
  totals: StaffAmountTotal[],
  fallbackCurrency: string
): string {
  if (totals.length === 0) {
    return formatStaffAmount(0, fallbackCurrency);
  }

  return totals.map((total) => formatStaffAmount(total.amount, total.currency)).join(" + ");
}
