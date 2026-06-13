import { createFileRoute } from "@tanstack/react-router";
import { getOptionalServerAuthMe } from "~/features/session/lib/server-auth";
import { Locale } from "~/shared/config/constants/locales";
import landingCss from "~/widgets/landing/landing.css?url";
import { LandingPage } from "~/widgets/landing/LandingPage";
import { buildLandingHead } from "~/widgets/landing/seo";
import { MarketingFooter } from "~/widgets/marketing-footer";
import { MarketingHeader } from "~/widgets/marketing-header";

export const Route = createFileRoute("/uk")({
  beforeLoad: async () => {
    const authMe = await getOptionalServerAuthMe();
    return { authMe };
  },
  head: () => {
    const head = buildLandingHead(Locale.UK);

    return {
      ...head,
      links: [...head.links, { rel: "stylesheet", href: landingCss }]
    };
  },
  component: LocalizedLandingPage
});

function LocalizedLandingPage() {
  const { authMe } = Route.useRouteContext();

  return (
    <>
      <MarketingHeader authMe={authMe} />
      <main>
        <LandingPage />
      </main>
      <MarketingFooter />
    </>
  );
}
