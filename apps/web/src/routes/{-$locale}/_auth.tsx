import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { getOptionalServerAuthMe } from "~/features/session/lib/server-auth";
import ROUTES, { DEFAULT_APP_ROUTE } from "~/shared/config/app/routes.config";

export const Route = createFileRoute("/{-$locale}/_auth")({
  beforeLoad: async () => {
    const authMe = await getOptionalServerAuthMe();

    if (authMe) {
      throw redirect({
        to: authMe.user.onboardingCompleted ? DEFAULT_APP_ROUTE : ROUTES.onboarding
      });
    }
  },
  component: () => (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Outlet />
    </div>
  )
});
