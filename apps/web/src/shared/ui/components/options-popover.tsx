import { MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";
import { useState } from "react";
import { cn } from "~/shared/lib/utils/cn";
import { Button } from "./button";
import { Icon, type IconSvgElement } from "./icon";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "./popover";

interface OptionsPopoverItem {
  key: string;
  label: ReactNode;
  onSelect: () => void | Promise<void>;
  icon?: IconSvgElement;
  destructive?: boolean;
  disabled?: boolean;
  className?: string;
  iconClassName?: string;
}

interface OptionsPopoverProps {
  items: OptionsPopoverItem[];
  triggerAriaLabel: string;
  triggerIcon?: IconSvgElement;
  triggerVariant?: React.ComponentProps<typeof Button>["variant"];
  triggerSize?: React.ComponentProps<typeof Button>["size"];
  triggerClassName?: string;
  triggerIconClassName?: string;
  contentClassName?: string;
  triggerLabel?: string;
  align?: React.ComponentProps<typeof PopoverContent>["align"];
  side?: React.ComponentProps<typeof PopoverContent>["side"];
  sideOffset?: React.ComponentProps<typeof PopoverContent>["sideOffset"];
}

export function OptionsPopover({
  items,
  triggerAriaLabel,
  triggerIcon = MoreHorizontalIcon,
  triggerVariant = "ghost",
  triggerSize = "icon-sm",
  triggerClassName,
  triggerIconClassName,
  triggerLabel,
  contentClassName,
  align = "start",
  side = "bottom",
  sideOffset = 6
}: OptionsPopoverProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant={triggerVariant}
          size={triggerSize}
          aria-label={triggerAriaLabel}
          className={cn("rounded-lg text-text-secondary", triggerClassName)}
        >
          <Icon
            icon={triggerIcon}
            size={18}
            strokeWidth={2.6}
            className={cn("text-current", triggerIconClassName)}
          />
          {triggerLabel && <span className="mr-2">{triggerLabel}</span>}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        side={side}
        align={align}
        sideOffset={sideOffset}
        className={cn("p-1.5", contentClassName)}
      >
        <div className="space-y-1">
          {items.map((item) => (
            <PopoverClose key={item.key} asChild>
              <button
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  void item.onSelect();
                }}
                className={cn(
                  "flex w-full items-center gap-3 cursor-pointer rounded-full corner-superellipse/1.25 px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-popup-muted",
                  item.destructive ? "text-destructive" : "text-popup-foreground",
                  item.disabled && "pointer-events-none opacity-50",
                  item.className
                )}
              >
                {item.icon && (
                  <Icon
                    icon={item.icon}
                    className={cn(
                      item.destructive ? "text-destructive" : "text-popup-foreground",
                      item.iconClassName
                    )}
                  />
                )}
                {item.label}
              </button>
            </PopoverClose>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
