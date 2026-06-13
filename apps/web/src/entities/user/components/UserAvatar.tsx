import { cn } from "~/shared/lib/utils/cn";

interface UserAvatarProps {
  avatarUrl?: string | null;
  name: string;
  className?: string;
  imageClassName?: string;
}

function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return initials || "U";
}

export function UserAvatar({ avatarUrl, name, className, imageClassName }: UserAvatarProps) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={cn("shrink-0 rounded-2xl object-cover", className, imageClassName)}
      />
    );
  }

  return (
    <div
      aria-label={name}
      role="img"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-2xl border border-input bg-background-secondary text-sm font-semibold text-text-secondary",
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
