import { Link } from "@tanstack/react-router";
import { ClientAvatar } from "~/entities/client/components/ClientAvatar";
import { StaffAvatar } from "~/entities/staff";
import ROUTES from "~/shared/config/app/routes.config";
import { cn } from "~/shared/lib/utils/cn";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";

export interface StudentItemLink {
  to: typeof ROUTES.clients | typeof ROUTES.staffClient | typeof ROUTES.staffGroup;
  params:
    | { id: string }
    | { staffToken: string; clientId: string }
    | { staffToken: string; groupId: string };
}

export interface StudentItemStaff {
  id: number;
  name: string;
  avatar: string | null;
}

interface StudentItemProps {
  id: number;
  name: string;
  avatarUrl?: string | null;
  warningTooltip?: string;
  staff?: StudentItemStaff | null;
  link?: StudentItemLink;
  readOnly?: boolean;
}

export function StudentItem({
  id,
  name,
  avatarUrl,
  warningTooltip,
  staff,
  link,
  readOnly
}: StudentItemProps) {
  const hasWarning = Boolean(warningTooltip);
  const isInteractive = Boolean(link) && !readOnly;
  const baseClassName = cn(
    "flex w-full items-center gap-3 rounded-2xl px-3 py-1.5 text-left text-sm font-medium text-foreground transition-colors corner-superellipse/1.25",
    isInteractive && "hover:bg-background-secondary",
    hasWarning &&
      "bg-[color-mix(in_oklab,var(--toast-warning)_18%,white)] text-[color-mix(in_oklab,var(--toast-warning)_72%,var(--foreground))] hover:bg-[color-mix(in_oklab,var(--toast-warning)_28%,white)]"
  );
  const activeClassName = cn(
    "flex w-full items-center gap-3 rounded-2xl bg-background-secondary px-3 py-1.5 text-left text-sm font-medium text-foreground transition-colors corner-superellipse/1.25",
    hasWarning &&
      "bg-[color-mix(in_oklab,var(--toast-warning)_28%,white)] text-[color-mix(in_oklab,var(--toast-warning)_72%,var(--foreground))]"
  );

  const content = (
    <>
      <ClientAvatar avatar={avatarUrl} name={name} seed={id} className="size-7" />
      <span className="min-w-0 flex-1 truncate">{name}</span>
      {staff && (
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="shrink-0">
                <StaffAvatar
                  avatar={staff.avatar}
                  name={staff.name}
                  className="size-5 bg-secondary ring-1 ring-background"
                />
              </span>
            </TooltipTrigger>
            <TooltipContent side="right">{staff.name}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </>
  );

  const item =
    !isInteractive || !link ? (
      <div className={baseClassName}>{content}</div>
    ) : (
      <Link
        to={link.to}
        params={link.params}
        className={baseClassName}
        activeProps={{
          className: activeClassName
        }}
      >
        {content}
      </Link>
    );

  if (!warningTooltip) {
    return item;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{item}</TooltipTrigger>
        <TooltipContent side="right">{warningTooltip}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
