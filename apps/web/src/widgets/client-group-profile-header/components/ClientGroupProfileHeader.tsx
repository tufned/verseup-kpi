import { PencilEdit02Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import type { ClientGroupWithMembersDto } from "@verseup/core";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { LinkBadge } from "~/shared/ui/components/link-badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";

interface ClientGroupProfileHeaderProps {
  group: ClientGroupWithMembersDto;
  onEdit?: () => void;
}

export function ClientGroupProfileHeader({
  group,
  onEdit
}: ClientGroupProfileHeaderProps): React.ReactElement {
  return (
    <div className="px-8 pt-8 pb-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-5">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-background-secondary corner-superellipse/1.5">
            <Icon icon={UserGroupIcon} size={32} className="text-text-secondary" />
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="mb-2 truncate text-2xl leading-tight font-semibold text-foreground">
              {group.title}
            </h1>

            <p className="text-sm text-text-secondary">
              {m.group_member_count({ count: group.members.length })}
            </p>

            {group.links.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {group.links.map((link) => (
                  <LinkBadge key={link} href={link} />
                ))}
              </div>
            )}
          </div>
        </div>

        {onEdit && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={onEdit}
                  aria-label={m.common_edit()}
                >
                  <Icon icon={PencilEdit02Icon} size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{m.common_edit()}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
    </div>
  );
}
