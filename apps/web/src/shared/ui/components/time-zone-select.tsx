import { useMemo, useRef, useState } from "react";
import { formatTimeZoneLabel, getTimeZoneOptions } from "~/shared/lib/time-zone";
import { cn } from "~/shared/lib/utils/cn";
import { Input } from "~/shared/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";

interface TimeZoneSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  id?: string;
  variant?: "default" | "dark";
  className?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
}

export function TimeZoneSelect({
  value,
  onValueChange,
  disabled,
  id,
  variant,
  className,
  searchPlaceholder = "Search time zone",
  emptyMessage = "Nothing found"
}: TimeZoneSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const portalContainerRef = useRef<HTMLDivElement>(null);
  const timeZoneOptions = useMemo(() => {
    const supported = getTimeZoneOptions();

    return supported.some((option) => option.value === value)
      ? supported
      : [{ value, label: formatTimeZoneLabel(value) }, ...supported].sort((left, right) =>
          left.label.localeCompare(right.label)
        );
  }, [value]);
  const selectedOption = timeZoneOptions.find((option) => option.value === value);
  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return timeZoneOptions;
    }

    return timeZoneOptions.filter(
      (option) =>
        option.label.toLowerCase().includes(normalizedQuery) ||
        option.value.toLowerCase().includes(normalizedQuery)
    );
  }, [query, timeZoneOptions]);

  return (
    <div ref={portalContainerRef}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            disabled={disabled}
            aria-expanded={open}
            className={cn(
              "flex h-10 w-full items-center justify-between rounded-[16px] corner-superellipse/1.125 border px-3 py-2 text-left text-sm font-medium outline-none transition-colors focus:ring-2 focus:ring-accent disabled:pointer-events-none disabled:opacity-50",
              variant === "dark"
                ? "border-transparent bg-popup-muted text-popup-foreground"
                : "border-input bg-background text-foreground",
              className
            )}
          >
            <span className="truncate">{selectedOption?.label ?? formatTimeZoneLabel(value)}</span>
          </button>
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
              variant={variant === "dark" ? "dark" : "default"}
            />

            <div
              className="max-h-72 min-h-0 touch-pan-y space-y-1 overflow-y-auto overscroll-contain pr-1"
              onWheelCapture={(event) => event.stopPropagation()}
              onTouchMoveCapture={(event) => event.stopPropagation()}
            >
              {filteredOptions.length > 0 ? (
                filteredOptions.map((timeZone) => {
                  const isSelected = timeZone.value === value;

                  return (
                    <button
                      key={timeZone.value}
                      type="button"
                      onClick={() => {
                        onValueChange(timeZone.value);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={cn(
                        "flex w-full items-center rounded-2xl corner-superellipse/1.25 px-3 py-2 text-left text-sm font-medium transition-colors",
                        isSelected
                          ? "bg-popup-foreground text-primary"
                          : "text-popup-text-muted hover:bg-popup-muted hover:text-popup-foreground"
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">{timeZone.label}</span>
                    </button>
                  );
                })
              ) : (
                <p className="px-3 py-2 text-sm text-popup-text-muted">{emptyMessage}</p>
              )}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
