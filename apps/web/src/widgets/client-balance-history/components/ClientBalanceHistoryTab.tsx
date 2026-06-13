import {
  BalanceTransactionReason,
  OfferingBillingMode,
  type ClientBalanceHistoryItemDto
} from "@verseup/core";
import {
  AlertCircleIcon,
  Calendar03Icon,
  CoinsDollarIcon,
  PencilEdit02Icon
} from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";
import { fetchClientBalanceHistory, fetchPublicClientBalanceHistory } from "~/entities/client";
import { formatPrice } from "~/entities/offering";
import { m } from "~/paraglide/messages";
import { formatShortDateTime } from "~/shared/lib/utils/format-short-date-time";
import logger from "~/shared/lib/utils/logger";
import { cn } from "~/shared/lib/utils/cn";
import { Badge } from "~/shared/ui/components/badge";
import { Icon } from "~/shared/ui/components/icon";
import { Loader } from "~/shared/ui/components/loader";

type ClientBalanceHistoryTabProps =
  | {
      clientId: number;
      clientToken?: never;
    }
  | {
      clientId?: never;
      clientToken: string;
    };

function getReasonLabel(reason: BalanceTransactionReason): string {
  switch (reason) {
    case BalanceTransactionReason.PaymentCredit:
      return m.student_balance_history_reason_payment_credit();
    case BalanceTransactionReason.AppointmentCompleted:
      return m.student_balance_history_reason_appointment_completed();
    case BalanceTransactionReason.LateCancellation:
      return m.student_balance_history_reason_late_cancellation();
    case BalanceTransactionReason.LateReschedule:
      return m.student_balance_history_reason_late_reschedule();
    case BalanceTransactionReason.ManualAdjustment:
      return m.student_balance_history_reason_manual_adjustment();
    default:
      return reason;
  }
}

function formatSignedUnitsDelta(value: number, billingMode: OfferingBillingMode): string {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  const count = Math.abs(value);

  return `${sign}${
    billingMode === OfferingBillingMode.Subscription
      ? m.inbox_payment_days({ count })
      : m.inbox_payment_appointments({ count })
  }`;
}

function getDeltaClassName(value: number): string {
  if (value > 0) {
    return "text-accent-secondary-color";
  }

  if (value < 0) {
    return "text-destructive";
  }

  return "text-text-secondary";
}

function getReasonIcon(reason: BalanceTransactionReason) {
  switch (reason) {
    case BalanceTransactionReason.PaymentCredit:
      return CoinsDollarIcon;
    case BalanceTransactionReason.AppointmentCompleted:
      return Calendar03Icon;
    case BalanceTransactionReason.ManualAdjustment:
      return PencilEdit02Icon;
    default:
      return AlertCircleIcon;
  }
}

export function ClientBalanceHistoryTab({ clientId, clientToken }: ClientBalanceHistoryTabProps) {
  const [items, setItems] = useState<ClientBalanceHistoryItemDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadBalanceHistory() {
      setIsLoading(true);

      try {
        const response =
          clientToken === undefined
            ? await fetchClientBalanceHistory(clientId)
            : await fetchPublicClientBalanceHistory(clientToken);

        if (!isCancelled) {
          setItems(
            response.filter(
              (item) => item.reason !== BalanceTransactionReason.SubscriptionDayElapsed
            )
          );
        }
      } catch (error) {
        logger.error(error);

        if (!isCancelled) {
          setItems([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadBalanceHistory();

    return () => {
      isCancelled = true;
    };
  }, [clientId, clientToken]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader size="lg" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-input p-10 text-center">
        <p className="text-base font-medium text-foreground">
          {m.student_balance_history_empty_title()}
        </p>
        <p className="mt-2 text-sm text-text-secondary">
          {m.student_balance_history_empty_description()}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[28px] border border-input bg-background">
      {items.map((item, index) => {
        const ReasonIcon = getReasonIcon(item.reason);
        const paymentAmountLabel =
          item.reason === BalanceTransactionReason.PaymentCredit &&
          item.paymentAmount !== null &&
          item.paymentCurrency !== null
            ? formatPrice(item.paymentAmount, item.paymentCurrency)
            : null;

        return (
          <article
            key={item.id}
            className={cn(
              "grid gap-4 px-5 py-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-start",
              index > 0 && "border-t border-input"
            )}
          >
            <div className="grid size-11 place-items-center rounded-full bg-background-secondary text-foreground">
              <Icon icon={ReasonIcon} size={19} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-semibold text-foreground">{item.offeringTitle}</p>
                <Badge variant="outline" className="bg-background-secondary">
                  {getReasonLabel(item.reason)}
                </Badge>
              </div>

              <p className="mt-2 text-sm text-text-secondary">
                {m.student_balance_history_changed_at({
                  date: formatShortDateTime(item.createdAt)
                })}
              </p>
            </div>

            <div className="min-w-32 sm:text-right">
              {paymentAmountLabel ? (
                <>
                  <p className="text-xs font-medium text-text-secondary">
                    {m.student_balance_history_payment_amount()}
                  </p>
                  <p className="mt-1 text-base font-semibold text-foreground">
                    {paymentAmountLabel}
                  </p>
                </>
              ) : null}

              <p className={cn("mt-2 text-sm font-semibold", getDeltaClassName(item.unitsDelta))}>
                {formatSignedUnitsDelta(item.unitsDelta, item.offeringBillingMode)}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
