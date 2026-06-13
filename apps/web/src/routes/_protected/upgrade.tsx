import { createFileRoute, getRouteApi, redirect } from "@tanstack/react-router";
import { UserAppAccessStatus, getUserAppAccessState } from "@verseup/core";
import ROUTES from "~/shared/config/app/routes.config";
import { UpgradePage } from "~/widgets/app-access";

const protectedRouteApi = getRouteApi("/_protected");

export const Route = createFileRoute("/_protected/upgrade")({
  beforeLoad: ({ context }) => {
    const appAccess = getUserAppAccessState(context.authMe.user);

    if (
      context.authMe.user.appAccess?.status === UserAppAccessStatus.Active &&
      appAccess.hasAccess
    ) {
      throw redirect({ to: ROUTES.landing });
    }
  },
  component: UpgradeRoute
});

function UpgradeRoute() {
  const { authMe } = protectedRouteApi.useRouteContext();

  return <UpgradePage initialUser={authMe.user} />;
}
