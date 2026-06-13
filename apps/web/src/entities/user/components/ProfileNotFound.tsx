import { Button } from "~/shared/ui/components/button";
import { Link } from "@tanstack/react-router";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";

export default function ProfileNotFound() {
  return (
    <div className="flex items-center justify-center px-6 py-10">
      <div className="max-w-md rounded-3xl border border-input bg-background p-8 text-center shadow-sm">
        <h1 className="text-2xl font-semibold text-foreground">
          {m.profile_public_not_found_title()}
        </h1>
        <p className="mt-3 text-sm leading-6 text-text-secondary">
          {m.profile_public_not_found_description()}
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link to={ROUTES.landing}>{m.common_go_home()}</Link>
        </Button>
      </div>
    </div>
  );
}
