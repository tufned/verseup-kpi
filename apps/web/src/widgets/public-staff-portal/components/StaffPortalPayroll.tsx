import { StaffEarningStatus, type PublicStaffPayrollDto } from "@verseup/core";
import { useEffect, useState } from "react";
import { StaffEarningsList, fetchPublicStaffPayroll } from "~/entities/staff";
import {
  buildStaffPayrollMonthOptions,
  filterStaffEarningsByMonth,
  formatStaffAmountTotals,
  formatStaffPayrollMonth,
  getCurrentStaffPayrollMonthKey,
  getStaffEarningTotals
} from "~/entities/staff/lib/payroll-earnings";
import { m } from "~/paraglide/messages";
import logger from "~/shared/lib/utils/logger";
import { Loader } from "~/shared/ui/components/loader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";

interface StaffPortalPayrollProps {
  staffToken: string;
}

export function StaffPortalPayroll({ staffToken }: StaffPortalPayrollProps) {
  const [payroll, setPayroll] = useState<PublicStaffPayrollDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPayrollMonth, setSelectedPayrollMonth] = useState(getCurrentStaffPayrollMonthKey);

  useEffect(() => {
    let cancelled = false;

    setIsLoading(true);

    fetchPublicStaffPayroll(staffToken)
      .then((data) => {
        if (!cancelled) {
          setPayroll(data);
        }
      })
      .catch((error) => {
        logger.error(error);

        if (!cancelled) {
          setPayroll(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [staffToken]);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <Loader size="lg" />
      </div>
    );
  }

  if (!payroll) {
    return null;
  }

  const { earnings, summary } = payroll;
  const payrollMonthOptions = buildStaffPayrollMonthOptions(earnings, selectedPayrollMonth);
  const selectedMonthEarnings = filterStaffEarningsByMonth(earnings, selectedPayrollMonth);
  const accruedTotals = getStaffEarningTotals(
    selectedMonthEarnings,
    StaffEarningStatus.Accrued,
    summary.currency
  );
  const paidTotals = getStaffEarningTotals(
    selectedMonthEarnings,
    StaffEarningStatus.Paid,
    summary.currency
  );

  return (
    <div className="flex h-full flex-col gap-6 px-6 py-5 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold text-foreground">{m.staff_payroll_title()}</h1>
        <Select value={selectedPayrollMonth} onValueChange={setSelectedPayrollMonth}>
          <SelectTrigger className="h-10 w-full sm:w-48" aria-label={m.staff_payroll_title()}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {payrollMonthOptions.map((month) => (
              <SelectItem key={month} value={month}>
                {formatStaffPayrollMonth(month)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-background-secondary p-4 corner-superellipse/1.25">
          <p className="text-xs text-text-secondary">{m.staff_payroll_accrued()}</p>
          <p className="mt-1 text-lg font-semibold text-foreground">
            {formatStaffAmountTotals(accruedTotals, summary.currency)}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-background-secondary p-4 corner-superellipse/1.25">
          <p className="text-xs text-text-secondary">{m.staff_payroll_paid()}</p>
          <p className="mt-1 text-lg font-semibold text-foreground">
            {formatStaffAmountTotals(paidTotals, summary.currency)}
          </p>
        </div>
      </div>

      <StaffEarningsList earnings={selectedMonthEarnings} />
    </div>
  );
}
