import { Link } from "@tanstack/react-router";
import {
  BubbleChatCancelIcon,
  Calendar02Icon,
  CheckmarkCircle02Icon,
  ComputerUserIcon,
  CreditCardIcon,
  Link04Icon,
  Mail01Icon,
  MoneyExchange03Icon,
  Payment02Icon,
  Tag01Icon,
  UserGroupIcon
} from "@hugeicons/core-free-icons";
import { useState } from "react";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { FAQAccordion, type FAQAccordionItem } from "~/shared/ui/components/faq-accordion";
import { Icon } from "~/shared/ui/components/icon";
import { ScrollReveal } from "~/shared/ui/components/scroll-reveal";
import { Section } from "~/shared/ui/components/section";
import { BOOK_A_DEMO_URL } from "~/shared/config/app/external-links.config";
import ROUTES from "~/shared/config/app/routes.config";
import { cn } from "~/shared/lib/utils/cn";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import {
  PRICING_MESSAGE_VALUES,
  PRICING_PLANS,
  TEAMS_PRICING_PLANS,
  formatUsdPrice,
  type BillingCycle
} from "./constants";

export type { BillingCycle } from "./constants";

export interface BillingPlan {
  price: string;
  suffix: string;
  note: string;
}

export const getBenefits = () => [
  { icon: UserGroupIcon, label: m.pricing_benefit_1() },
  { icon: Tag01Icon, label: m.pricing_benefit_2() },
  { icon: MoneyExchange03Icon, label: m.pricing_benefit_3() },
  { icon: Mail01Icon, label: m.pricing_benefit_4() },
  { icon: CreditCardIcon, label: m.pricing_benefit_5() },
  { icon: BubbleChatCancelIcon, label: m.pricing_benefit_6() },
  { icon: ComputerUserIcon, label: m.pricing_benefit_7() },
  { icon: Calendar02Icon, label: m.pricing_benefit_8() },
  { icon: Link04Icon, label: m.pricing_benefit_9() },
  { icon: CheckmarkCircle02Icon, label: m.pricing_benefit_10() }
];

export const getTeamsBenefits = () => [
  { icon: CheckmarkCircle02Icon, label: m.pricing_teams_benefit_everything() },
  { icon: UserGroupIcon, label: m.pricing_teams_benefit_seats() },
  { icon: ComputerUserIcon, label: m.pricing_teams_benefit_workspace() },
  { icon: Calendar02Icon, label: m.pricing_teams_benefit_calendar() },
  { icon: Payment02Icon, label: m.pricing_teams_benefit_payroll() }
];

const getPricingFaqItems = (): FAQAccordionItem[] => [
  {
    question: m.pricing_faq_1_question(),
    answer: m.pricing_faq_1_answer(PRICING_MESSAGE_VALUES)
  },
  {
    question: m.pricing_faq_2_question(),
    answer: m.pricing_faq_2_answer()
  },
  {
    question: m.pricing_faq_3_question(),
    answer: m.pricing_faq_3_answer()
  },
  {
    question: m.pricing_faq_4_question(),
    answer: m.pricing_faq_4_answer()
  },
  {
    question: m.pricing_faq_5_question(),
    answer: m.pricing_faq_5_answer()
  }
];

export const getSelectedPlan = (billingCycle: BillingCycle): BillingPlan => {
  const pricingPlan = PRICING_PLANS[billingCycle];

  if (billingCycle === "yearly") {
    return {
      price: formatUsdPrice(pricingPlan.priceUsd),
      suffix: m.pricing_yearly_suffix(),
      note: m.pricing_yearly_note()
    };
  }

  return {
    price: formatUsdPrice(pricingPlan.priceUsd),
    suffix: m.pricing_monthly_suffix(),
    note: m.pricing_monthly_note()
  };
};

export const getTeamsSelectedPlan = (billingCycle: BillingCycle): BillingPlan => {
  const pricingPlan = TEAMS_PRICING_PLANS[billingCycle];

  if (billingCycle === "yearly") {
    return {
      price: formatUsdPrice(pricingPlan.priceUsd),
      suffix: m.pricing_yearly_suffix(),
      note: m.pricing_yearly_note()
    };
  }

  return {
    price: formatUsdPrice(pricingPlan.priceUsd),
    suffix: m.pricing_monthly_suffix(),
    note: m.pricing_monthly_note()
  };
};

export type PricingPlanKey = "pro" | "teams";

export function PricingPlans({
  billingCycle,
  hideCta = false,
  className,
  onSelectPlan
}: {
  billingCycle: BillingCycle;
  hideCta?: boolean;
  className?: string;
  onSelectPlan?: (plan: PricingPlanKey) => void;
}) {
  const proPlan = getSelectedPlan(billingCycle);
  const teamsPlan = getTeamsSelectedPlan(billingCycle);
  const benefits = getBenefits();
  const teamsBenefits = getTeamsBenefits();

  return (
    <div
      className={cn(
        "mx-auto grid w-full max-w-[440px] gap-6 md:gap-7 lg:max-w-3xl lg:grid-cols-2 lg:items-start",
        className
      )}
    >
      <PricingCard
        selectedPlan={proPlan}
        benefits={benefits}
        hideCta={hideCta}
        badgeLabel={m.pricing_popular_badge()}
        ctaLabel={onSelectPlan ? m.pricing_switch_to_pro() : undefined}
        onCtaClick={onSelectPlan ? () => onSelectPlan("pro") : undefined}
      />
      <PricingCard
        selectedPlan={teamsPlan}
        benefits={teamsBenefits}
        planName={m.pricing_teams_plan_name()}
        planLabel={m.pricing_teams_plan_label()}
        hideCta={hideCta}
        ctaLabel={onSelectPlan ? m.pricing_switch_to_teams() : m.pricing_book_demo_call()}
        ctaHref={onSelectPlan ? undefined : BOOK_A_DEMO_URL}
        onCtaClick={onSelectPlan ? () => onSelectPlan("teams") : undefined}
      />
    </div>
  );
}

export function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("yearly");
  const faqItems = getPricingFaqItems();

  return (
    <>
      <section className="bg-background pt-28 pb-14 sm:pt-32 md:pt-34 md:pb-18">
        <div className="mx-auto max-w-5xl px-4 sm:px-8 lg:px-12">
          <ScrollReveal>
            <div className="mx-auto text-center">
              <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-[1.05] text-primary sm:text-5xl md:text-6xl">
                {m.pricing_hero_title()}
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base text-text-secondary md:text-lg">
                {m.pricing_hero_description()}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal className="mt-8 flex flex-col items-center">
            <BillingTabs value={billingCycle} onChange={setBillingCycle} />

            <p className="mt-4 text-sm font-medium text-text-secondary">
              <span className="font-semibold text-accent-secondary-color">
                {m.pricing_savings_prefix()}
              </span>{" "}
              {m.pricing_savings_suffix()}
            </p>
          </ScrollReveal>

          <ScrollReveal className="mt-9">
            <PricingPlans billingCycle={billingCycle} />
          </ScrollReveal>
        </div>
      </section>

      <RiskFreeSection />

      <Section id="faq" padding="md">
        <div className="mx-auto max-w-[720px] pt-12">
          <ScrollReveal>
            <h2 className="mb-8 text-center text-3xl font-semibold leading-[1.1] text-primary md:text-4xl">
              {m.pricing_faq_title()}
            </h2>
          </ScrollReveal>

          <ScrollReveal>
            <FAQAccordion items={faqItems} valuePrefix="pricing-faq" />
          </ScrollReveal>
        </div>
      </Section>
    </>
  );
}

export function BillingTabs({
  value,
  onChange
}: {
  value: BillingCycle;
  onChange: (value: BillingCycle) => void;
}) {
  return (
    <div className="grid grid-cols-2 rounded-full corner-superellipse/1.25 bg-background-secondary p-1">
      <button
        type="button"
        aria-pressed={value === "yearly"}
        onClick={() => onChange("yearly")}
        className={
          "h-10 rounded-full px-5 text-sm font-semibold transition-all outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 " +
          (value === "yearly"
            ? "bg-background text-primary shadow-sm"
            : "text-text-tertiary hover:text-primary")
        }
      >
        {m.pricing_yearly_label()}
      </button>
      <button
        type="button"
        aria-pressed={value === "monthly"}
        onClick={() => onChange("monthly")}
        className={
          "h-10 rounded-full px-5 text-sm font-semibold transition-all outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 " +
          (value === "monthly"
            ? "bg-background text-primary shadow-sm"
            : "text-text-tertiary hover:text-primary")
        }
      >
        {m.pricing_monthly_label()}
      </button>
    </div>
  );
}

export function PricingCard({
  selectedPlan,
  benefits,
  hideCta = false,
  planName = m.pricing_plan_name(),
  planLabel = m.pricing_plan_label(),
  badgeLabel,
  ctaLabel,
  ctaHref,
  onCtaClick
}: {
  selectedPlan: BillingPlan;
  benefits: ReturnType<typeof getBenefits>;
  hideCta?: boolean;
  planName?: string;
  planLabel?: string;
  badgeLabel?: string;
  ctaLabel?: string;
  ctaHref?: string;
  onCtaClick?: () => void;
}) {
  return (
    <article className="rounded-[28px] corner-superellipse/1.5 bg-background-secondary p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold leading-none text-primary">{planName}</h2>
        {badgeLabel ? (
          <span className="inline-flex rounded-full bg-accent-secondary-color px-3 py-1.5 text-sm font-semibold text-white">
            {badgeLabel}
          </span>
        ) : null}
      </div>

      <p className="mt-3 text-base font-medium text-text-secondary! headline-font-accent">
        {planLabel}
      </p>

      <div className="mt-7 flex flex-wrap items-end gap-2.5">
        <span className="text-4xl font-semibold leading-none sm:text-5xl">
          {selectedPlan.price}
        </span>
        <span className="pb-1.5 text-sm font-medium leading-tight text-text-secondary">
          {selectedPlan.suffix}
          <br />
          {selectedPlan.note}
        </span>
      </div>

      {!hideCta && onCtaClick ? (
        <Button
          type="button"
          size="lg"
          className="mt-7 h-12 w-full text-[15px]"
          onClick={onCtaClick}
        >
          {ctaLabel ?? m.pricing_cta()}
        </Button>
      ) : (
        <Button asChild size="lg" className="mt-7 h-12 w-full text-[15px]">
          {ctaHref ? (
            <a href={ctaHref}>{ctaLabel ?? m.pricing_cta()}</a>
          ) : (
            <Link to={localizeHref(ROUTES.signup)}>{ctaLabel ?? m.pricing_cta()}</Link>
          )}
        </Button>
      )}

      <div className="pt-6">
        <ul className="space-y-4">
          {benefits.map((benefit) => (
            <li
              key={benefit.label}
              className="flex items-center gap-3 text-sm text-text-secondary font-medium"
            >
              <Icon icon={benefit.icon} size={20} className="text-text-secondary" />
              <span>{benefit.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

function RiskFreeSection() {
  return (
    <section className="bg-[#181818] py-16 text-white sm:py-20 lg:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-8 lg:grid-cols-[330px_minmax(0,1fr)] lg:gap-20 lg:px-12">
        <ScrollReveal>
          <div className="text-center lg:text-left">
            <p className="text-5xl font-semibold leading-[0.93] text-white! sm:text-6xl headline-font-accent">
              {m.pricing_risk_free_badge_line_1()}
              <br />
              {m.pricing_risk_free_badge_line_2()}
            </p>
            <p className="mt-4 text-sm font-semibold tracking-wide text-popup-text-muted! headline-font-accent">
              {m.pricing_risk_free_badge_caption()}
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal>
          <h2 className="text-4xl font-semibold leading-[1.05] text-white sm:text-5xl">
            {m.pricing_risk_free_title()}
          </h2>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-popup-text-muted sm:text-lg">
            {m.pricing_risk_free_description()}
          </p>
        </ScrollReveal>
      </div>
    </section>
  );
}
