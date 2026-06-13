import { ByTheNumbersSection } from "./by-the-numbers";
import { FAQSection } from "./faq";
import { FinalCTASection } from "./final-cta";
import { HeroSection } from "./hero";
import { HowItWorksSection } from "./how-it-works";
import { LandingPricingSection } from "./pricing";
import { PublicProfileSection } from "./public-profile";
import { SocialFollowSection } from "./social-follow";
import { SupportersSection } from "./supporters";
import { VideoOverviewSection } from "./video-overview";

export function LandingPage() {
  return (
    <>
      <HeroSection />
      <SupportersSection />
      <HowItWorksSection />
      <PublicProfileSection />
      <VideoOverviewSection />
      <ByTheNumbersSection />
      <LandingPricingSection />
      <FAQSection />
      <SocialFollowSection />
      <FinalCTASection />
    </>
  );
}
