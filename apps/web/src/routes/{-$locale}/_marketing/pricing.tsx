import { createFileRoute } from "@tanstack/react-router";
import landingCss from "~/widgets/landing/landing.css?url";
import { PricingPage, buildPricingHead, resolvePricingLocale } from "~/widgets/pricing";

export const Route = createFileRoute("/{-$locale}/_marketing/pricing")({
  head: ({ params }) => {
    const head = buildPricingHead(resolvePricingLocale(params.locale));

    return {
      ...head,
      links: [...head.links, { rel: "stylesheet", href: landingCss }]
    };
  },
  component: PricingRoute
});

function PricingRoute() {
  return <PricingPage />;
}
