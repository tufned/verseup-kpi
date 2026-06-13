import { Link } from "@tanstack/react-router";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { Button } from "~/shared/ui/components/button";
import { Logo } from "~/shared/ui/components/logo";

export function StaffPageNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
      <Logo icon ariaHidden className="h-10 opacity-20" />
      <h1 className="mt-6 text-2xl font-semibold text-foreground">
        {m.staff_portal_not_found_title()}
      </h1>
      <p className="mt-3 text-sm leading-6 text-text-secondary">
        {m.staff_portal_not_found_description()}
      </p>
      <Button asChild variant="outline" className="mt-6">
        <Link to={ROUTES.landing}>{m.common_go_home()}</Link>
      </Button>
    </div>
  );
}
