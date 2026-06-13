import { Link, createFileRoute } from "@tanstack/react-router";
import { Button } from "~/shared/ui/components/button";
import { buildApiUrl } from "~/shared/lib/http-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";
import ROUTES from "~/shared/config/app/routes.config";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import { m } from "~/paraglide/messages";
import { Logo } from "~/shared/ui/components/logo";

export const Route = createFileRoute("/{-$locale}/_auth/signup")({
  component: SignupPage
});

function SignupPage() {
  const googleAuthUrl = buildApiUrl(API_ROUTES.auth.google);

  return (
    <div className="flex w-full max-w-[420px] flex-col items-center px-6">
      <Logo icon className="h-10" />

      <h1 className="mt-6 text-[17px] font-semibold tracking-tight text-foreground">
        {m.signup_title()}
      </h1>

      <Button asChild size="lg" className="mt-10 h-13 w-full px-6 text-[15px]">
        <a href={googleAuthUrl}>
          <img src="/icons/google.svg" alt="" className="size-5" />
          {m.signup_continue_with_google()}
        </a>
      </Button>

      <p className="mt-6 max-w-[320px] text-center text-[14px] text-text-secondary">
        {m.signup_terms_prefix()}{" "}
        <Link
          to={localizeHref(ROUTES.terms)}
          className="font-semibold text-foreground hover:underline underline-offset-2"
        >
          {m.signup_terms_of_service()}
        </Link>{" "}
        {m.signup_and()}{" "}
        <Link
          to={localizeHref(ROUTES.privacy)}
          className="font-semibold text-foreground hover:underline underline-offset-2"
        >
          {m.signup_privacy_policy()}
        </Link>
        .
      </p>

      <p className="mt-4 text-[14px] text-text-secondary">
        {m.signup_have_account()}{" "}
        <Link
          to={localizeHref(ROUTES.login)}
          className="font-semibold text-foreground hover:underline underline-offset-2"
        >
          {m.signup_log_in()}
        </Link>
      </p>
    </div>
  );
}
