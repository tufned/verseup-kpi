"use client";

import { Calendar03Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import type { Matcher } from "react-day-picker";
import { cn } from "~/shared/lib/utils/cn";
import { formatLongDate, parseISODate, toISODate } from "~/shared/lib/utils/date.utils";
import { Calendar } from "./calendar";
import { Icon } from "./icon";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  minDate?: Date;
  maxDate?: Date;
  /** Days that should be rendered as unavailable (non-selectable). */
  disabledDates?: Matcher | Matcher[];
  formatLabel?: (date: Date) => string;
}

export function DatePicker({
  value,
  onChange,
  placeholder,
  disabled,
  className,
  minDate,
  maxDate,
  disabledDates,
  formatLabel = formatLongDate
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = parseISODate(value);

  const disabledMatchers: Matcher[] = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
    ...(disabledDates ? (Array.isArray(disabledDates) ? disabledDates : [disabledDates]) : [])
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "flex h-9 w-full items-center gap-2 rounded-[16px] corner-superellipse/1.125 bg-popup-muted px-3 text-left text-sm text-popup-foreground outline-none transition-colors focus:ring-2 focus:ring-accent disabled:pointer-events-none disabled:opacity-50",
            !selected && "text-popup-text-muted",
            className
          )}
        >
          <Icon icon={Calendar03Icon} size={16} className="shrink-0 text-popup-text-muted" />
          <span className="flex-1 truncate">{selected ? formatLabel(selected) : placeholder}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(date) => {
            if (date) {
              onChange(toISODate(date));
              setOpen(false);
            }
          }}
          disabled={disabledMatchers.length > 0 ? disabledMatchers : undefined}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}
