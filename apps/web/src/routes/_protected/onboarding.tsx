import { createFileRoute } from "@tanstack/react-router";
import landingCss from "~/widgets/landing/landing.css?url";
import { OnboardingPage } from "~/widgets/onboarding";

export const Route = createFileRoute("/_protected/onboarding")({
  head: () => ({
    links: [{ rel: "stylesheet", href: landingCss }]
  }),
  component: OnboardingPage
});
