import { OfferingBillingMode } from "@verseup/core";
import {
  formatPrice,
  formatSubscriptionMonthlyRate,
  formatSubscriptionPlanDays,
  getSubscriptionPlanMonthlyPrice
} from "~/entities/offering";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Tabs, TabsList, TabsTrigger } from "~/shared/ui/components/tabs";
import type { CheckoutActions, CheckoutReadyState } from "../types";

interface CheckoutSummaryCardProps {
  state: CheckoutReadyState;
  actions: CheckoutActions;
}

export function CheckoutSummaryCard({ state, actions }: CheckoutSummaryCardProps) {
  const isSubscription = state.offering.billingMode === OfferingBillingMode.Subscription;
  const subscriptionMonthlyPrice = isSubscription
    ? getSubscriptionPlanMonthlyPrice(state.totalPrice, state.currentUnits)
    : 0;

  function handleUnitsChange(value: string) {
    const nextUnits = Number(value);

    if (!Number.isFinite(nextUnits) || nextUnits === state.currentUnits) {
      return;
    }

    actions.onUnitsChange(nextUnits);
  }

  return (
    <aside className="lg:sticky lg:top-6">
      <div className="rounded-[30px] border border-input bg-background p-5 shadow-xs sm:p-6">
        <p className="text-sm font-semibold text-foreground">
          {m.payment_checkout_summary_title()}
        </p>

        {state.step === "form" ? (
          <div className="mt-5">
            <p className="mb-3 text-xs font-semibold text-text-secondary">
              {isSubscription ? m.common_subscription_period() : m.common_package()}
            </p>
            <Tabs
              value={String(state.currentUnits)}
              onValueChange={handleUnitsChange}
              className="gap-0"
            >
              <TabsList className="w-full">
                {state.unitValues.map((unitValue) => (
                  <TabsTrigger
                    key={unitValue}
                    value={String(unitValue)}
                    className="min-w-12 text-sm"
                  >
                    {isSubscription ? formatSubscriptionPlanDays(unitValue) : unitValue}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        ) : null}

        <div className="mt-6 space-y-4 border-y border-input/70 py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">{state.offering.title}</p>
              <p className="mt-1 text-sm leading-5 text-text-secondary">
                {!isSubscription
                  ? `${state.currentUnits} × ${formatPrice(state.unitPrice, state.offering.currency)}`
                  : m.payment_subscription_plan_total({
                      rate: formatSubscriptionMonthlyRate(
                        subscriptionMonthlyPrice,
                        state.offering.currency
                      ),
                      period: formatSubscriptionPlanDays(state.currentUnits)
                    })}
              </p>
            </div>
          </div>

          <div className="flex items-end justify-between gap-4">
            <p className="text-sm font-semibold text-text-secondary">
              {m.payment_checkout_total_label()}
            </p>
            <p className="text-3xl leading-none font-semibold text-foreground">
              {formatPrice(state.totalPrice, state.offering.currency)}
            </p>
          </div>
        </div>

        {state.step === "form" ? (
          <Button
            type="submit"
            form="payment-form"
            disabled={
              !state.isFormValid ||
              state.isConfirmingPayment ||
              (state.isClientFlow && !state.hasPaymentInstructions && state.totalPrice > 0)
            }
            className="mt-5 h-12 w-full"
          >
            {state.isConfirmingPayment
              ? m.common_saving()
              : state.totalPrice === 0
                ? m.payment_get_free_service()
                : m.payment_buy_now()}
          </Button>
        ) : state.step === "details" ? (
          <div className="mt-5 flex flex-col gap-3">
            <Button
              type="button"
              onClick={actions.onConfirmPayment}
              disabled={state.isConfirmingPayment}
            >
              {state.isConfirmingPayment ? m.common_saving() : m.payment_confirm_payment()}
            </Button>
            <Button type="button" variant="outline" onClick={actions.onBackToForm}>
              {isSubscription ? m.payment_edit_period() : m.payment_edit_package()}
            </Button>
          </div>
        ) : null}

        <p
          className={`mt-4 min-h-10 text-sm leading-6 ${
            state.confirmError ? "text-destructive" : "text-text-secondary"
          }`}
        >
          {state.sidebarMessage}
        </p>
      </div>
    </aside>
  );
}
