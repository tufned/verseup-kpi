import { Link, createFileRoute } from "@tanstack/react-router";
import { Button } from "~/shared/ui/components/button";
import { buildApiUrl } from "~/shared/lib/http-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";
import ROUTES from "~/shared/config/app/routes.config";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import { m } from "~/paraglide/messages";
import { Logo } from "~/shared/ui/components/logo";

export const Route = createFileRoute("/{-$locale}/_auth/login")({
  component: LoginPage
});

function LoginPage() {
  const googleAuthUrl = buildApiUrl(API_ROUTES.auth.google);

  return (
    <div className="flex w-full max-w-[420px] flex-col items-center px-6">
      <Logo icon className="h-10" />

      <h1 className="mt-6 text-[17px] font-semibold tracking-tight text-foreground">
        {m.login_title()}
      </h1>

      <Button asChild size="lg" className="mt-10 h-13 w-full px-6 text-[15px]">
        <a href={googleAuthUrl}>
          <img src="/icons/google.svg" alt="" className="size-5" />
          {m.login_continue_with_google()}
        </a>
      </Button>

      <p className="mt-6 text-[14px] text-text-secondary">
        {m.login_no_account()}{" "}
        <Link
          to={localizeHref(ROUTES.signup)}
          className="font-semibold text-foreground hover:underline underline-offset-2"
        >
          {m.login_sign_up()}
        </Link>{" "}
        {m.login_or()}{" "}
        <Link
          to={localizeHref(ROUTES.landing)}
          className="font-semibold text-foreground hover:underline underline-offset-2"
        >
          {m.login_learn_more()}
        </Link>
      </p>
    </div>
  );
}
