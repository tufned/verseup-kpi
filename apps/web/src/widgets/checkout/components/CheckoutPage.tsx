import {
  ArrowLeft01Icon,
  Calendar03Icon,
  CheckmarkCircle02Icon,
  Clock01Icon
} from "@hugeicons/core-free-icons";
import { OfferingBillingMode } from "@verseup/core";
import { Link } from "@tanstack/react-router";
import { formatSubscriptionPlanDays } from "~/entities/offering";
import { UserAvatar } from "~/entities/user";
import { PaymentForm } from "~/features/payment";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { Icon, type IconSvgElement } from "~/shared/ui/components/icon";
import { CheckoutDetails } from "./CheckoutDetails";
import { CheckoutSummaryCard } from "./CheckoutSummaryCard";
import type { CheckoutActions, CheckoutReadyState } from "../types";

interface CheckoutPageProps {
  state: CheckoutReadyState;
  actions: CheckoutActions;
}

export function CheckoutPage({ state, actions }: CheckoutPageProps) {
  return (
    <div className="mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-6xl flex-col px-4 py-5 sm:px-8">
      <CheckoutBackLink state={state} />

      <div className="grid flex-1 items-start gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="min-w-0 space-y-5">
          <CheckoutOverview state={state} />
          <CheckoutStepContent state={state} actions={actions} />
        </div>

        <CheckoutSummaryCard state={state} actions={actions} />
      </div>
    </div>
  );
}

function CheckoutOverview({ state }: { state: CheckoutReadyState }) {
  return (
    <section className="rounded-[30px] border border-input bg-background px-5 py-5 sm:px-7 sm:py-6">
      <CheckoutHeader state={state} />
      <CheckoutOfferingSummary state={state} />
      <CheckoutInfoGrid state={state} />
    </section>
  );
}

function CheckoutBackLink({ state }: { state: CheckoutReadyState }) {
  return state.isClientFlow ? (
    <Link
      to={ROUTES.clientPage}
      params={{ clientToken: state.clientToken ?? "" }}
      className="inline-flex items-center gap-2 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground"
    >
      <Icon icon={ArrowLeft01Icon} size={16} />
      <span>{m.common_back()}</span>
    </Link>
  ) : (
    <Link
      to={ROUTES.profile.index}
      params={{ publicSlug: state.profile.user.publicSlug }}
      className="inline-flex items-center gap-2 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground"
    >
      <Icon icon={ArrowLeft01Icon} size={16} />
      <span>{m.common_back()}</span>
    </Link>
  );
}

function CheckoutHeader({ state }: { state: CheckoutReadyState }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <UserAvatar
          avatarUrl={state.profile.user.avatarUrl}
          name={state.profile.user.displayName}
          className="size-16"
        />
        <div>
          <p className="text-xs font-semibold tracking-[0.08em] text-text-secondary uppercase">
            {m.payment_checkout_tutor_label()}
          </p>
          <h1 className="mt-1 text-2xl leading-none font-semibold text-foreground sm:text-3xl">
            {state.profile.user.displayName}
          </h1>
        </div>
      </div>
    </div>
  );
}

function CheckoutOfferingSummary({ state }: { state: CheckoutReadyState }) {
  return (
    <div className="mt-6 max-w-2xl">
      <h2 className="text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
        {state.offering.title}
      </h2>
      <p className="mt-3 max-w-xl text-sm leading-6 text-text-secondary sm:text-base sm:leading-7">
        {state.offering.description}
      </p>
    </div>
  );
}

function CheckoutInfoGrid({ state }: { state: CheckoutReadyState }) {
  const isSubscription = state.offering.billingMode === OfferingBillingMode.Subscription;
  const timingTitle = isSubscription
    ? m.common_subscription_period()
    : m.payment_checkout_duration_title();
  const timingValue = isSubscription
    ? formatSubscriptionPlanDays(state.currentUnits)
    : state.offering.duration !== null
      ? `${state.offering.duration} ${m.common_minutes()}`
      : m.payment_checkout_lessons_value({ count: String(state.currentUnits) });

  return (
    <div className="mt-5 grid gap-3 md:grid-cols-3">
      <CheckoutInfoItem icon={Clock01Icon} title={timingTitle} value={timingValue} />
      <CheckoutInfoItem
        icon={Calendar03Icon}
        title={m.payment_checkout_policy_title()}
        value={resolvePolicyText(state.profile.user.cancellationPolicyHours)}
      />
      <CheckoutInfoItem
        icon={CheckmarkCircle02Icon}
        title={m.payment_checkout_next_step_title()}
        value={
          state.step === "details"
            ? m.payment_checkout_next_step_details()
            : m.payment_checkout_next_step_form()
        }
      />
    </div>
  );
}

function CheckoutInfoItem({
  icon,
  title,
  value
}: {
  icon: IconSvgElement;
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-[20px] border border-input bg-background-secondary px-4 py-3">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-background text-foreground">
          <Icon icon={icon} size={17} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-text-secondary">{title}</p>
          <p className="mt-1 text-sm leading-5 font-semibold text-foreground">{value}</p>
        </div>
      </div>
    </div>
  );
}

function resolvePolicyText(cancellationPolicyHours: number | null): string {
  if (cancellationPolicyHours === null) {
    return m.payment_checkout_policy_not_set();
  }

  return m.payment_checkout_policy_hours({ hours: String(cancellationPolicyHours) });
}

function CheckoutStepContent({ state, actions }: CheckoutPageProps) {
  if (state.step === "details") {
    return (
      <CheckoutDetails
        paymentLinks={state.paymentInstructions.links}
        paymentInstructionsText={state.paymentInstructions.text}
        bankDetails={state.paymentInstructions.bankDetails}
      />
    );
  }

  return (
    <PaymentForm
      formId="payment-form"
      mode={state.isClientFlow ? "client-link" : "public"}
      onSubmit={actions.onFormSubmit}
      onValidityChange={actions.setIsFormValid}
    />
  );
}
