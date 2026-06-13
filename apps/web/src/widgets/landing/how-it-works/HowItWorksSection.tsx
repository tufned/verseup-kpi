import { Section } from "~/shared/ui/components/section";
import { HowItWorksTabs } from "./components/HowItWorksTabs";

export function HowItWorksSection() {
  return (
    <Section id="how-it-works" container={false} className="overflow-hidden">
      <HowItWorksTabs />
    </Section>
  );
}
