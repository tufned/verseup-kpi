import { createFileRoute, getRouteApi, redirect } from "@tanstack/react-router";
import { UserAppAccessStatus } from "@verseup/core";
import ROUTES from "~/shared/config/app/routes.config";
import { SubscriptionSettingsPage } from "~/widgets/app-access";

const protectedRouteApi = getRouteApi("/_protected");

export const Route = createFileRoute("/_protected/settings/subscription")({
  beforeLoad: ({ context }) => {
    if (context.authMe.user.appAccess?.status === UserAppAccessStatus.Trialing) {
      throw redirect({ to: ROUTES.settings.general });
    }
  },
  component: SubscriptionSettingsRoute
});

function SubscriptionSettingsRoute() {
  const { authMe } = protectedRouteApi.useRouteContext();

  return <SubscriptionSettingsPage initialUser={authMe.user} />;
}
