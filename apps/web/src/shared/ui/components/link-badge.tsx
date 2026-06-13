import { Link04Icon } from "@hugeicons/core-free-icons";
import { useMemo } from "react";
import {
  getFaviconUrl,
  getGenericLinkLabel,
  getLinkService,
  parseUrl
} from "~/shared/lib/link/link-services";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "./icon";

interface LinkBadgeProps {
  href: string;
  className?: string;
}

export function LinkBadge({ href, className }: LinkBadgeProps) {
  const parsed = useMemo(() => parseUrl(href), [href]);

  if (!parsed) return null;

  const service = getLinkService(href);
  const label = service?.label ?? getGenericLinkLabel(href);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={href}
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-background-secondary",
        className
      )}
    >
      {service ? (
        <img
          src={getFaviconUrl(service.faviconDomain)}
          alt=""
          aria-hidden="true"
          className="size-5 shrink-0 rounded-[4px]"
        />
      ) : (
        <Icon icon={Link04Icon} size={18} className="shrink-0 text-text-secondary" />
      )}
      <span className="truncate">{label}</span>
    </a>
  );
}
