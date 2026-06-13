import { UserGroupIcon } from "@hugeicons/core-free-icons";
import type { StaffAssignmentMember } from "@verseup/core";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "~/shared/ui/components/icon";
import { StaffAvatar } from "./StaffAvatar";

interface StaffAssignmentAvatarsProps {
  members: StaffAssignmentMember[];
  size?: number;
  className?: string;
}

export function StaffAssignmentAvatars({
  members,
  size = 28,
  className
}: StaffAssignmentAvatarsProps) {
  if (members.length === 0) {
    return (
      <div
        style={{ width: size, height: size }}
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full bg-secondary corner-superellipse/1.5",
          className
        )}
      >
        <Icon icon={UserGroupIcon} size={Math.round(size * 0.5)} className="text-text-secondary" />
      </div>
    );
  }

  if (members.length === 1) {
    const member = members[0];

    return (
      <StaffAvatar
        avatar={member.avatar}
        name={member.name}
        size={size}
        className={cn("bg-secondary", className)}
      />
    );
  }

  const shown = members.slice(0, 3);

  return (
    <div className={cn("flex shrink-0 -space-x-2", className)}>
      {shown.map((member, index) => (
        <StaffAvatar
          key={member.id}
          avatar={member.avatar}
          name={member.name}
          size={size}
          style={{ zIndex: shown.length - index }}
          className="bg-secondary ring-2 ring-background"
        />
      ))}
    </div>
  );
}
