import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowRight01Icon,
  UserGroupIcon
} from "@hugeicons/core-free-icons";
import { Icon } from "~/shared/ui/components/icon";
import { StudentItem } from "./StudentItem";
import ROUTES from "~/shared/config/app/routes.config";
import { m } from "~/paraglide/messages";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";
import type { StudentItemLink, StudentItemStaff } from "./StudentItem";

interface CollapsibleGroupMember {
  id: number;
  name: string;
  avatar: string | null;
}

interface CollapsibleGroupData {
  id: number;
  title: string;
  offeringId: number | null;
  staff?: StudentItemStaff | null;
  members: CollapsibleGroupMember[];
}

interface CollapsibleGroupProps {
  group: CollapsibleGroupData;
  getClientLink?: (client: CollapsibleGroupMember) => StudentItemLink | undefined;
  getGroupLink?: (group: CollapsibleGroupData) => StudentItemLink | undefined;
  onCreateStudent?: (offeringId: number, groupId: number) => void;
  readOnly?: boolean;
}

export function CollapsibleGroup({
  group,
  getClientLink,
  getGroupLink,
  onCreateStudent,
  readOnly
}: CollapsibleGroupProps) {
  const [isOpen, setIsOpen] = useState(true);
  const groupLink = getGroupLink?.(group);
  const isGroupInteractive = Boolean(groupLink) || !readOnly;
  const headerClassName =
    "group/collapse flex w-full items-center gap-3 rounded-2xl corner-superellipse/1.25 px-3 py-1.5 text-left text-sm font-medium text-foreground transition-colors hover:bg-background-secondary";
  const headerInner = (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          setIsOpen((currentValue) => !currentValue);
        }}
        aria-label={group.title}
        className="flex size-7 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:bg-background-secondary-hover corner-superellipse/1.5"
      >
        <span className="relative flex size-4 items-center justify-center">
          <Icon
            icon={UserGroupIcon}
            size={20}
            strokeWidth={1.6}
            className="absolute transition-opacity group-hover/collapse:opacity-0"
          />
          <Icon
            icon={isOpen ? ArrowDown01Icon : ArrowRight01Icon}
            size={18}
            className="absolute opacity-0 transition-opacity group-hover/collapse:opacity-100"
          />
        </span>
      </button>
      <span className="flex-1 truncate text-sm">{group.title}</span>
      {onCreateStudent && group.offeringId !== null && (
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onCreateStudent(group.offeringId as number, group.id);
                }}
                aria-label={m.sidebar_create_student_for_group()}
                className="flex size-7 shrink-0 items-center justify-center rounded-md text-text-secondary opacity-0 transition-opacity hover:bg-background-secondary-hover corner-superellipse/1.25 group-hover/collapse:opacity-100 focus-visible:opacity-100 cursor-pointer"
              >
                <Icon icon={Add01Icon} size={16} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">{m.sidebar_create_student_for_group()}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </>
  );

  return (
    <div>
      {!isGroupInteractive ? (
        <div className={headerClassName}>{headerInner}</div>
      ) : (
        <Link
          to={groupLink?.to ?? ROUTES.groups}
          params={groupLink?.params ?? { id: String(group.id) }}
          className={headerClassName}
          activeProps={{
            className:
              "flex w-full items-center gap-3 rounded-2xl bg-background-secondary px-3 py-1.5 text-sm font-medium text-foreground transition-colors corner-superellipse/1.25"
          }}
        >
          {headerInner}
        </Link>
      )}

      {isOpen && (
        <div className="mt-0.5 space-y-0.5 pl-6">
          {group.members.map((member) => {
            const link = getClientLink?.(member);

            return (
              <StudentItem
                key={member.id}
                id={member.id}
                name={member.name}
                avatarUrl={member.avatar}
                staff={group.staff}
                link={link}
                readOnly={readOnly && !link}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
