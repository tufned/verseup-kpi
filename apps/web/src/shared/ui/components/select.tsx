import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { ArrowDown01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "./icon";

interface SelectTriggerProps extends React.ComponentProps<typeof SelectPrimitive.Trigger> {
  variant?: "default" | "dark";
}

function Select(props: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />;
}

function SelectValue(props: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

function SelectGroup(props: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

function SelectLabel({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("px-3 py-2 text-xs font-semibold text-popup-text-muted", className)}
      {...props}
    />
  );
}

function SelectTrigger({ className, children, variant = "default", ...props }: SelectTriggerProps) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      className={cn(
        "group/select-trigger flex h-9 w-full items-center justify-between gap-2 rounded-[16px] corner-superellipse/1.125 border border-input bg-background-secondary px-3 py-1 text-base text-foreground outline-none transition-[color] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus:ring-2 focus:ring-accent [&>span]:line-clamp-1",
        variant === "dark" &&
          "border-none bg-popup-muted text-popup-foreground data-placeholder:text-popup-text-muted hover:bg-popup-muted/80",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <Icon
          icon={ArrowDown01Icon}
          size={16}
          className="shrink-0 text-current opacity-60 transition-transform duration-200 group-data-[state=open]/select-trigger:rotate-180"
        />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  position = "popper",
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        position={position}
        className={cn(
          "bg-popup-background text-popup-foreground backdrop-blur-xl",
          "animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
          "relative z-50 max-h-96 min-w-32 overflow-hidden rounded-[20px] corner-superellipse/1.25 p-2 shadow-[0px_2px_10px_0px_rgba(20,20,20,0.08)]",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
          className
        )}
        {...props}
      >
        <SelectPrimitive.Viewport
          className={cn(
            "p-0",
            position === "popper" && "w-full min-w-(--radix-select-trigger-width)"
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-default items-center gap-3 rounded-2xl corner-superellipse/1.25 px-3 py-2 text-sm font-medium text-popup-text-muted outline-none select-none transition-colors focus:bg-popup-muted focus:text-popup-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-[state=checked]:bg-popup-muted data-[state=checked]:text-popup-foreground",
        className
      )}
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <span className="absolute right-3 flex size-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Icon icon={Tick02Icon} size={14} className="text-current" />
        </SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  );
}

export { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue };
