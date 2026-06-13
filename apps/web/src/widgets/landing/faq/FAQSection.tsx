import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { MailReceive02Icon } from "@hugeicons/core-free-icons";
import { ScrollReveal } from "~/shared/ui/components/scroll-reveal";
import { Section } from "~/shared/ui/components/section";
import { getFaq } from "./constants";
import { FAQAccordion } from "~/shared/ui/components/faq-accordion";

export function FAQSection() {
  const faq = getFaq();
  return (
    <Section id="faq">
      <div className="mx-auto max-w-[720px]">
        <ScrollReveal>
          <h2 className="section-headline mb-10 sm:mb-14 text-center">{faq.headline}</h2>
        </ScrollReveal>

        <ScrollReveal>
          <FAQAccordion items={faq.items} />
        </ScrollReveal>

        <ScrollReveal>
          <div className="mt-10 sm:mt-14 flex flex-col items-center justify-center gap-3">
            <p className="text-sm text-text-secondary">{faq.contactCard.title}</p>
            <a href={faq.contactCard.href}>
              <Button>
                <Icon icon={MailReceive02Icon} />
                {faq.contactCard.cta}
              </Button>
            </a>
          </div>
        </ScrollReveal>
      </div>
    </Section>
  );
}
