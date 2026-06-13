import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AccentHeadline } from "~/shared/ui/components/accent-headline";
import { ScrollReveal } from "~/shared/ui/components/scroll-reveal";
import { Section } from "~/shared/ui/components/section";
import ROUTES from "~/shared/config/app/routes.config";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import { BillingTabs, PricingPlans, type BillingCycle } from "~/widgets/pricing";
import { m } from "~/paraglide/messages";

export function LandingPricingSection() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("yearly");

  return (
    <Section id="pricing" background="white">
      <div className="mx-auto max-w-5xl">
        <ScrollReveal>
          <div className="mx-auto text-center">
            <p className="mx-auto mb-5 w-fit rounded-full bg-accent/9 px-4 py-2 text-sm font-semibold text-text-accent">
              {m.landing_pricing_eyebrow()}
            </p>
            <h2 className="section-headline mx-auto max-w-4xl">
              <AccentHeadline text={m.landing_pricing_headline()} />
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base font-medium leading-relaxed text-text-secondary sm:text-lg">
              {m.landing_pricing_description()}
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

        <ScrollReveal>
          <Link
            to={localizeHref(ROUTES.pricing)}
            className="mx-auto mt-6 block w-fit text-sm font-semibold text-text-secondary transition-colors hover:text-primary underline underline-offset-4"
          >
            {m.landing_pricing_view_details()}
          </Link>
        </ScrollReveal>
      </div>
    </Section>
  );
}
