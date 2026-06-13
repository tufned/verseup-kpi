import { useMemo, type CSSProperties } from "react";
import { cn } from "~/shared/lib/utils/cn";
import { generateClientAvatar } from "../lib/client-avatar";

interface ClientAvatarProps {
  avatar?: string | null;
  name: string;
  seed?: string | number | null;
  size?: number;
  className?: string;
  imageClassName?: string;
  style?: CSSProperties;
}

export function ClientAvatar({
  avatar,
  name,
  seed,
  size,
  className,
  imageClassName,
  style
}: ClientAvatarProps) {
  const fallbackSeed = `${(seed ?? name) || "client"}`;
  const src = useMemo(() => avatar ?? generateClientAvatar(fallbackSeed), [avatar, fallbackSeed]);
  const sizeStyle = size === undefined ? undefined : { width: size, height: size };

  return (
    <div
      style={{ ...sizeStyle, ...style }}
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        className
      )}
    >
      <img
        src={src}
        alt={name}
        className={cn("size-full rounded-[inherit] object-cover", imageClassName)}
      />
    </div>
  );
}
