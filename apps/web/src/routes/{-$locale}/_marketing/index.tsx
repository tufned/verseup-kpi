import { createFileRoute } from "@tanstack/react-router";
import landingCss from "~/widgets/landing/landing.css?url";
import { LandingPage } from "~/widgets/landing/LandingPage";
import { buildLandingHead, resolveLandingLocale } from "~/widgets/landing/seo";

export const Route = createFileRoute("/{-$locale}/_marketing/")({
  head: ({ params }) => {
    const head = buildLandingHead(resolveLandingLocale(params.locale));

    return {
      ...head,
      links: [...head.links, { rel: "stylesheet", href: landingCss }]
    };
  },
  component: LandingPage
});
