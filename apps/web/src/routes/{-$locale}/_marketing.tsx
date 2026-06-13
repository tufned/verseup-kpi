import { Outlet, createFileRoute } from "@tanstack/react-router";
import { getOptionalServerAuthMe } from "~/features/session/lib/server-auth";
import { MarketingFooter } from "~/widgets/marketing-footer";
import { MarketingHeader } from "~/widgets/marketing-header";

export const Route = createFileRoute("/{-$locale}/_marketing")({
  beforeLoad: async () => {
    const authMe = await getOptionalServerAuthMe();
    return { authMe };
  },
  component: MarketingLayout
});

function MarketingLayout() {
  const { authMe } = Route.useRouteContext();

  return (
    <>
      <MarketingHeader authMe={authMe} />
      <main>
        <Outlet />
      </main>
      <MarketingFooter />
    </>
  );
}
