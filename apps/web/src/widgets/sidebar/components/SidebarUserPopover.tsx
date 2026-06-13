import { UserAppAccessStatus, getUserAppAccessState, type AuthMeDto } from "@verseup/core";
import { UserIcon } from "@hugeicons/core-free-icons";
import { Icon } from "~/shared/ui/components/icon";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";
import { UserPopoverContent } from "./UserPopoverContent";

interface SidebarUserPopoverProps {
  user: AuthMeDto["user"] | null;
}

export function SidebarUserPopover({ user }: SidebarUserPopoverProps) {
  const access = user ? getUserAppAccessState(user) : null;
  const planLabel =
    user?.appAccess?.status === UserAppAccessStatus.Active
      ? access?.hasTeamsAccess
        ? "Teams"
        : "Pro"
      : "Trial";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="flex w-full items-center gap-3 rounded-lg p-1 text-left transition-colors hover:bg-background-secondary corner-superellipse/1.25">
          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-background-secondary corner-superellipse/1.5">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Icon icon={UserIcon} size={18} className="text-text-secondary" />
              </div>
            )}
          </div>
          <div>
            <p className="flex-1 truncate text-base font-semibold text-foreground">
              {user?.displayName}
            </p>
            <p className="truncate text-sm font-semibold text-text-tertiary">{planLabel}</p>
          </div>
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" align="center" sideOffset={14}>
        <UserPopoverContent initialUser={user} />
      </PopoverContent>
    </Popover>
  );
}
