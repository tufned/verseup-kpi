import { Outlet, createFileRoute, redirect, useLocation } from "@tanstack/react-router";
import { UserAppAccessStatus, getUserAppAccessState } from "@verseup/core";
import { getServerAuthMe } from "~/features/session/lib/server-auth";
import { SessionBootstrap } from "~/features/session/ui/SessionBootstrap";
import ROUTES, { DEFAULT_APP_ROUTE } from "~/shared/config/app/routes.config";
import { setServerLocaleFromLanguage } from "~/shared/lib/i18n/entity-locale";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import { SetupChecklistWidget } from "~/widgets/setup-checklist";

export const Route = createFileRoute("/_protected")({
  beforeLoad: async ({ location }) => {
    const authMe = await getServerAuthMe();

    if (!authMe) {
      throw redirect({ href: localizeHref(ROUTES.login) });
    }

    setServerLocaleFromLanguage(authMe.user.language);

    const isUpgradeRoute = location.pathname === ROUTES.upgrade;
    const isOnboardingRoute = location.pathname === ROUTES.onboarding;

    if (!authMe.user.onboardingCompleted && !isOnboardingRoute) {
      throw redirect({ to: ROUTES.onboarding });
    }

    if (authMe.user.onboardingCompleted && isOnboardingRoute) {
      throw redirect({ to: DEFAULT_APP_ROUTE });
    }

    const appAccess = getUserAppAccessState(authMe.user);

    if (
      isUpgradeRoute &&
      authMe.user.appAccess?.status === UserAppAccessStatus.Active &&
      appAccess.hasAccess
    ) {
      throw redirect({ to: ROUTES.landing });
    }

    if (!appAccess.hasAccess && !isUpgradeRoute) {
      throw redirect({ to: ROUTES.upgrade });
    }

    return { authMe };
  },
  component: ProtectedLayout
});

function ProtectedLayout() {
  const { authMe } = Route.useRouteContext();
  const location = useLocation();
  const shouldShowSetupChecklist =
    location.pathname !== ROUTES.onboarding && location.pathname !== ROUTES.upgrade;

  return (
    <SessionBootstrap authMe={authMe}>
      <Outlet />
      {shouldShowSetupChecklist ? <SetupChecklistWidget /> : null}
    </SessionBootstrap>
  );
}
