import { HugeiconsIcon } from "@hugeicons/react";
import type { ComponentProps } from "react";

export type { IconSvgElement } from "@hugeicons/react";
type IconProps = ComponentProps<typeof HugeiconsIcon>;

export function Icon({ size = 20, color = "currentColor", strokeWidth = 1.9, ...rest }: IconProps) {
  return <HugeiconsIcon size={size} color={color} strokeWidth={strokeWidth} {...rest} />;
}
