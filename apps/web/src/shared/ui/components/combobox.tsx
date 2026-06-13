"use client";

import { Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useMemo, useRef, useState } from "react";
import { cn } from "~/shared/lib/utils/cn";
import { Button } from "./button";
import { Icon } from "./icon";
import { Input } from "./input";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

interface ComboboxOption {
  value: string;
  label: string;
}

interface ComboboxMultipleProps {
  options: ComboboxOption[];
  value: string[];
  placeholder: string;
  searchPlaceholder: string;
  disabled?: boolean;
  onChange: (value: string[]) => void;
}

interface ComboboxChipsProps {
  items: ComboboxOption[];
  onRemove?: (value: string) => void;
  emptyLabel?: string;
  className?: string;
  chipClassName?: string;
}

export function ComboboxMultiple({
  options,
  value,
  placeholder,
  searchPlaceholder,
  disabled = false,
  onChange
}: ComboboxMultipleProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const portalContainerRef = useRef<HTMLDivElement>(null);

  const selectedOptions = useMemo(
    () => options.filter((option) => value.includes(option.value)),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return options;
    }

    return options.filter((option) => option.label.toLowerCase().includes(normalizedQuery));
  }, [options, query]);

  function toggleOption(nextValue: string) {
    if (value.includes(nextValue)) {
      onChange(value.filter((currentValue) => currentValue !== nextValue));
      return;
    }

    onChange([...value, nextValue]);
  }

  return (
    <div ref={portalContainerRef}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <div
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled}
            aria-expanded={open}
            onKeyDown={(event) => {
              if (disabled) {
                return;
              }

              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setOpen((currentOpen) => !currentOpen);
              }
            }}
            className={cn(
              "flex min-h-9 w-full cursor-pointer rounded-[16px] corner-superellipse/1.125 bg-popup-muted px-2.5 py-1.5 text-left text-base text-popup-foreground outline-none transition-[color] focus:ring-2 focus:ring-accent",
              disabled && "pointer-events-none cursor-not-allowed opacity-50",
              value.length === 0 && "items-center px-3 py-1 text-popup-text-muted"
            )}
          >
            {selectedOptions.length > 0 ? (
              <ComboboxChips
                items={selectedOptions}
                onRemove={toggleOption}
                className="w-full"
                chipClassName="bg-background text-foreground"
              />
            ) : (
              <span className="truncate">{placeholder}</span>
            )}
          </div>
        </PopoverTrigger>

        <PopoverContent
          container={portalContainerRef.current ?? undefined}
          className="w-(--radix-popover-trigger-width) p-2"
        >
          <div className="space-y-2">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              variant="dark"
            />

            <div
              className="max-h-64 min-h-0 touch-pan-y space-y-1 overflow-y-auto overscroll-contain pr-1"
              onWheelCapture={(event) => event.stopPropagation()}
              onTouchMoveCapture={(event) => event.stopPropagation()}
            >
              {filteredOptions.map((option) => {
                const isSelected = value.includes(option.value);

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => toggleOption(option.value)}
                    className={cn(
                      "flex w-full items-center cursor-pointer gap-3 rounded-2xl corner-superellipse/1.25 px-3 py-2 text-left text-sm font-medium transition-colors",
                      isSelected
                        ? "bg-popup-foreground text-primary"
                        : "text-popup-text-muted hover:bg-popup-muted hover:text-popup-foreground"
                    )}
                  >
                    <span className="flex-1 truncate">{option.label}</span>
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                        isSelected ? "border-primary" : "border-popup-text-muted"
                      )}
                    >
                      {isSelected && <Icon icon={Tick02Icon} size={14} className="text-current" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function ComboboxChips({
  items,
  onRemove,
  emptyLabel,
  className,
  chipClassName
}: ComboboxChipsProps) {
  if (items.length === 0) {
    if (!emptyLabel) {
      return null;
    }

    return <p className={cn("text-sm text-popup-text-muted", className)}>{emptyLabel}</p>;
  }

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {items.map((item) => (
        <div
          key={item.value}
          className={cn(
            "inline-flex items-center gap-1 rounded-full bg-popup-foreground py-1 pl-3 pr-1.5 text-sm font-medium text-primary",
            chipClassName
          )}
        >
          <span>{item.label}</span>
          {onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="size-5 rounded-full"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onRemove(item.value);
              }}
            >
              <Icon icon={Cancel01Icon} size={16} />
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}
