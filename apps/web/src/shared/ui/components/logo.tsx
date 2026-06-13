import { Link } from "@tanstack/react-router";
import ROUTES from "~/shared/config/app/routes.config";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import { cn } from "~/shared/lib/utils/cn";

interface LogoProps {
  icon?: boolean;
  link?: boolean;
  ariaHidden?: boolean;
  className?: string;
}

export function Logo({ icon = false, link = false, ariaHidden = false, className }: LogoProps) {
  const img = (
    <img
      src={`/icons/${icon ? "logomark.svg" : "textmark.svg"}`}
      alt={ariaHidden ? "" : "VerseUp"}
      aria-hidden={ariaHidden}
      className={cn("h-6 w-auto", className)}
    />
  );

  if (link) {
    return (
      <Link to={localizeHref(ROUTES.landing)} className="flex items-center gap-2">
        {img}
      </Link>
    );
  }

  return <div className="flex items-center gap-2">{img}</div>;
}
