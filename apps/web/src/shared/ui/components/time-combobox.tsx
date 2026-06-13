"use client";

import { Clock01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "~/shared/lib/utils/cn";
import { buildTimeOptions, normalizeTime } from "~/shared/lib/utils/date.utils";
import { Icon } from "./icon";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

function formatTimeOption(value: string): string {
  return value.replace(/^0(?=\d:)/, "");
}

interface TimeComboboxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  disabled?: boolean;
  stepMinutes?: number;
  invalid?: boolean;
  disabledOptions?: string[];
}

export function TimeCombobox({
  value,
  onChange,
  placeholder,
  className,
  inputClassName,
  disabled,
  stepMinutes = 15,
  invalid,
  disabledOptions = []
}: TimeComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(() => formatTimeOption(value));
  const triggerRef = useRef<HTMLInputElement>(null);
  const selectingOptionRef = useRef(false);

  useEffect(() => {
    setQuery(formatTimeOption(value));
  }, [value]);

  const options = useMemo(() => buildTimeOptions(stepMinutes), [stepMinutes]);
  const disabledOptionSet = useMemo(() => new Set(disabledOptions), [disabledOptions]);

  const filtered = useMemo(() => {
    const q = query.trim();
    const qCompact = q.replace(/[:.\s]/g, "");
    if (!q) {
      return options;
    }
    return options.filter(
      (opt) =>
        formatTimeOption(opt).startsWith(q) ||
        formatTimeOption(opt).replace(":", "").startsWith(qCompact) ||
        opt.startsWith(q) ||
        opt.replace(":", "").startsWith(qCompact)
    );
  }, [options, query]);

  function commit(raw: string) {
    const normalized = normalizeTime(raw);
    if (normalized) {
      onChange(normalized);
      setQuery(formatTimeOption(normalized));
    } else {
      setQuery(formatTimeOption(value));
    }
  }

  return (
    <Popover open={open && filtered.length > 0} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div
          className={cn(
            "flex h-9 w-full items-center gap-2 rounded-[16px] corner-superellipse/1.125 bg-popup-muted px-3 text-popup-foreground transition-colors max-w-[120px]",
            "focus-within:ring-2 focus-within:ring-accent",
            disabled && "pointer-events-none opacity-50",
            invalid && "ring-2 ring-destructive",
            className
          )}
        >
          <Icon icon={Clock01Icon} size={16} className="shrink-0 text-popup-text-muted" />
          <input
            ref={triggerRef}
            type="text"
            inputMode="numeric"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!open) setOpen(true);
            }}
            onFocus={() => {
              setOpen(true);
            }}
            onClick={(e) => {
              e.stopPropagation();
              setOpen(true);
            }}
            onBlur={() => {
              if (selectingOptionRef.current) {
                selectingOptionRef.current = false;
                return;
              }
              commit(query);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const firstEnabled = filtered.find((option) => !disabledOptionSet.has(option));
                if (firstEnabled) {
                  onChange(firstEnabled);
                  setQuery(formatTimeOption(firstEnabled));
                  setOpen(false);
                } else {
                  commit(query);
                  setOpen(false);
                }
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            placeholder={placeholder}
            className={cn(
              "flex-1 bg-transparent text-sm outline-none placeholder:text-popup-text-muted",
              inputClassName
            )}
            disabled={disabled}
          />
        </div>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) p-1"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div
          className="max-h-56 min-h-0 touch-pan-y overflow-y-auto overscroll-contain pr-1"
          onWheelCapture={(e) => e.stopPropagation()}
          onTouchMoveCapture={(e) => e.stopPropagation()}
        >
          {filtered.map((opt) => {
            const isDisabled = disabledOptionSet.has(opt);

            return (
              <button
                key={opt}
                type="button"
                disabled={isDisabled}
                onMouseDown={(e) => {
                  e.preventDefault();
                  if (isDisabled) return;
                  selectingOptionRef.current = true;
                  onChange(opt);
                  setQuery(formatTimeOption(opt));
                  setOpen(false);
                  triggerRef.current?.blur();
                }}
                className={cn(
                  "flex w-full items-center rounded-xl corner-superellipse/1.125 px-3 py-1.5 text-left text-sm font-medium transition-colors",
                  opt === value
                    ? "bg-popup-foreground text-primary"
                    : "text-popup-text-muted hover:bg-popup-muted hover:text-popup-foreground",
                  isDisabled &&
                    "cursor-not-allowed opacity-45 hover:bg-transparent hover:text-popup-text-muted"
                )}
              >
                {formatTimeOption(opt)}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
