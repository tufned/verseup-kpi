import type { CSSProperties } from "react";
import { cn } from "~/shared/lib/utils/cn";

interface StaffAvatarProps {
  avatar?: string | null;
  name: string;
  size?: number;
  className?: string;
  imageClassName?: string;
  style?: CSSProperties;
}

function getStaffInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return initials || "S";
}

export function StaffAvatar({
  avatar,
  name,
  size,
  className,
  imageClassName,
  style
}: StaffAvatarProps) {
  const sizeStyle = size === undefined ? undefined : { width: size, height: size };

  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        style={{ ...sizeStyle, ...style }}
        className={cn("shrink-0 rounded-full object-cover", className, imageClassName)}
      />
    );
  }

  return (
    <div
      aria-label={name}
      role="img"
      style={{ ...sizeStyle, ...style }}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border border-input bg-background-secondary text-sm font-semibold text-text-secondary",
        className
      )}
    >
      {getStaffInitials(name)}
    </div>
  );
}
