import { Section } from "~/shared/ui/components/section";
import { HeroContent } from "./components/HeroContent";

export function HeroSection() {
  return (
    <Section padding="none" container={false} className="relative overflow-hidden">
      <div className="relative flex flex-col mt-[14vh] pb-12 sm:pb-16 md:pb-20">
        <HeroContent />
      </div>
    </Section>
  );
}
