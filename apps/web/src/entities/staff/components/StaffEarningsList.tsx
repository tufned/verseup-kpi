import { CoinsDollarIcon } from "@hugeicons/core-free-icons";
import { StaffCompensationMode, StaffEarningStatus, type StaffEarningDto } from "@verseup/core";
import { formatShortDateTime } from "~/shared/lib/utils/format-short-date-time";
import { cn } from "~/shared/lib/utils/cn";
import { Badge } from "~/shared/ui/components/badge";
import { Icon } from "~/shared/ui/components/icon";
import { m } from "~/paraglide/messages";
import { formatStaffAmount } from "../lib/format-amount";

interface StaffEarningsListProps {
  earnings: StaffEarningDto[];
  className?: string;
}

function getEarningTitle(earning: StaffEarningDto): string {
  return earning.note ?? earning.clientName ?? earning.offeringTitle ?? m.staff_earning_manual();
}

function getEarningDetails(earning: StaffEarningDto, title: string): string[] {
  const details: string[] = [];

  if (earning.offeringTitle && earning.offeringTitle !== title) {
    details.push(earning.offeringTitle);
  }

  if (earning.clientName && earning.clientName !== title) {
    details.push(earning.clientName);
  }

  if (earning.unitsCount > 0) {
    details.push(`x${earning.unitsCount}`);
  }

  if (earning.compensationMode === StaffCompensationMode.Percent) {
    details.push(`${earning.commissionPercent ?? 0}%`);
  } else if (earning.unitRate !== null) {
    details.push(formatStaffAmount(earning.unitRate, earning.currency));
  }

  return details;
}

function getEarningStatusLabel(status: StaffEarningStatus): string {
  return status === StaffEarningStatus.Paid ? m.staff_earning_paid() : m.staff_earning_accrued();
}

export function StaffEarningsList({ earnings, className }: StaffEarningsListProps) {
  if (earnings.length === 0) {
    return (
      <div
        className={cn("rounded-3xl border border-dashed border-input p-10 text-center", className)}
      >
        <p className="text-base font-medium text-foreground">{m.staff_earnings_empty()}</p>
      </div>
    );
  }

  return (
    <div
      className={cn("overflow-hidden rounded-[28px] border border-input bg-background", className)}
    >
      {earnings.map((earning, index) => {
        const title = getEarningTitle(earning);
        const details = getEarningDetails(earning, title);
        const isPaid = earning.status === StaffEarningStatus.Paid;

        return (
          <article
            key={earning.id}
            className={cn(
              "grid gap-4 px-5 py-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-start",
              index > 0 && "border-t border-input"
            )}
          >
            <div
              className={cn(
                "grid size-11 place-items-center rounded-full",
                isPaid
                  ? "bg-accent-secondary-color/12 text-accent-secondary-color"
                  : "bg-background-secondary text-foreground"
              )}
            >
              <Icon icon={CoinsDollarIcon} size={19} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="min-w-0 truncate text-base font-semibold text-foreground">{title}</p>
                <Badge
                  variant={isPaid ? "default" : "secondary"}
                  className={isPaid ? undefined : "bg-background-secondary"}
                >
                  {getEarningStatusLabel(earning.status)}
                </Badge>
              </div>

              <p className="mt-2 text-sm text-text-secondary">
                {formatShortDateTime(earning.createdAt)}
              </p>

              {details.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {details.map((detail) => (
                    <span
                      key={detail}
                      className="inline-flex rounded-full border border-border bg-background-secondary px-2.5 py-1 text-xs font-medium text-text-secondary corner-superellipse/1"
                    >
                      {detail}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="min-w-32 sm:text-right">
              <p className="text-xs font-medium text-text-secondary">
                {m.staff_earning_amount_label()}
              </p>
              <p className="mt-1 text-base font-semibold text-foreground">
                {formatStaffAmount(earning.amount, earning.currency)}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
