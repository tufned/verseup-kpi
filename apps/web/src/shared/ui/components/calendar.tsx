"use client";

import * as React from "react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { DayPicker, getDefaultClassNames } from "react-day-picker";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "./icon";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  modifiers,
  modifiersClassNames,
  ...props
}: CalendarProps) {
  const defaults = getDefaultClassNames();

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      modifiers={{ past: { before: startOfToday }, ...modifiers }}
      modifiersClassNames={{
        past: "text-popup-text-muted/60 line-through decoration-popup-text-muted/40",
        ...modifiersClassNames
      }}
      classNames={{
        ...defaults,
        months: "flex flex-col gap-4",
        month: "flex flex-col gap-3",
        month_caption: "flex items-center justify-center pt-1",
        caption_label: "text-sm font-semibold text-popup-foreground",
        nav: "flex items-center justify-between absolute inset-x-3 top-3 pointer-events-none",
        button_previous: cn(
          "size-7 rounded-full inline-flex items-center justify-center text-popup-text-muted hover:text-popup-foreground hover:bg-popup-muted transition-colors pointer-events-auto"
        ),
        button_next: cn(
          "size-7 rounded-full inline-flex items-center justify-center text-popup-text-muted hover:text-popup-foreground hover:bg-popup-muted transition-colors pointer-events-auto"
        ),
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday:
          "text-popup-text-muted rounded-md w-9 h-9 flex items-center justify-center font-medium text-[0.7rem] uppercase tracking-wide",
        week: "flex w-full mt-1",
        day: "size-9 p-0 text-center text-sm relative",
        day_button: cn(
          "size-9 inline-flex items-center justify-center rounded-full text-sm font-medium text-popup-foreground transition-colors hover:bg-popup-muted aria-selected:bg-popup-foreground aria-selected:text-primary aria-selected:hover:bg-popup-foreground"
        ),
        today: "rounded-full bg-white [&>button]:text-primary",
        outside: "text-popup-text-muted/50 aria-selected:text-popup-text-muted",
        disabled: "text-popup-text-muted! pointer-events-none! opacity-30",
        hidden: "invisible",
        ...classNames
      }}
      components={{
        Chevron: ({ orientation }) => (
          <Icon
            icon={orientation === "left" ? ArrowLeft01Icon : ArrowRight01Icon}
            size={16}
            className="text-current"
          />
        )
      }}
      {...props}
    />
  );
}
