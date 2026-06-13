"use client";

import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Tick02Icon } from "@hugeicons/core-free-icons";

import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "./icon";

type CheckboxProps = Omit<React.ComponentProps<typeof CheckboxPrimitive.Root>, "children"> & {
  children?: React.ReactNode;
  contentClassName?: string;
  controlClassName?: string;
  label?: React.ReactNode;
  labelClassName?: string;
  text?: React.ReactNode;
  textClassName?: string;
};

function Checkbox({
  children,
  className,
  contentClassName,
  controlClassName,
  label,
  labelClassName,
  text,
  textClassName,
  ...props
}: CheckboxProps) {
  const hasContent = children != null || label != null || text != null;

  const checkbox = (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        hasContent
          ? "group/checkbox flex w-full cursor-pointer items-start gap-3 rounded-2xl corner-superellipse/1.25 border border-transparent bg-transparent px-4 py-3 text-left text-sm transition-all outline-none hover:bg-background-secondary data-[state=checked]:border-primary/30 data-[state=checked]:bg-primary/10 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50"
          : "peer border-input dark:bg-input/30 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:data-[state=checked]:bg-primary data-[state=checked]:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-6 shrink-0 rounded-full border-2 shadow-xs transition-shadow outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {hasContent ? (
        <>
          <span
            data-slot="checkbox-control"
            className={cn(
              "mt-0.5 grid size-6 shrink-0 place-content-center rounded-full border-2 border-input text-transparent shadow-xs transition-colors group-data-[state=checked]/checkbox:border-primary group-data-[state=checked]/checkbox:bg-primary group-data-[state=checked]/checkbox:text-primary-foreground dark:group-data-[state=checked]/checkbox:bg-primary",
              controlClassName
            )}
          >
            <CheckboxPrimitive.Indicator
              data-slot="checkbox-indicator"
              className="grid place-content-center text-current transition-none"
            >
              <Icon icon={Tick02Icon} className="size-4" />
            </CheckboxPrimitive.Indicator>
          </span>
          <span data-slot="checkbox-content" className={cn("min-w-0 flex-1", contentClassName)}>
            {children ? (
              children
            ) : (
              <span className="block space-y-1">
                {label ? (
                  <span className={cn("block text-sm font-medium text-foreground", labelClassName)}>
                    {label}
                  </span>
                ) : null}
                {text ? (
                  <span
                    className={cn(
                      "block text-sm",
                      label ? "leading-6 text-muted-foreground" : "font-medium text-foreground",
                      textClassName
                    )}
                  >
                    {text}
                  </span>
                ) : null}
              </span>
            )}
          </span>
        </>
      ) : (
        <CheckboxPrimitive.Indicator
          data-slot="checkbox-indicator"
          className="grid place-content-center text-current transition-none"
        >
          <Icon icon={Tick02Icon} className="size-4" />
        </CheckboxPrimitive.Indicator>
      )}
    </CheckboxPrimitive.Root>
  );

  return checkbox;
}

export { Checkbox };
