import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Sun01Icon,
  SunriseIcon,
  SunsetIcon
} from "@hugeicons/core-free-icons";
import { addDaysToDateKey, getZonedDateKey } from "@verseup/core";
import { useEffect, useMemo, useState } from "react";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "~/shared/ui/components/icon";
import type { AppointmentSlotOption } from "../lib/appointment-scheduling";

interface AppointmentSlotPickerProps {
  isLoading: boolean;
  slotsByDate: Map<string, AppointmentSlotOption[]>;
  selectedDate: string;
  selectedStartTime: string;
  timeZone: string;
  onSelect: (slot: AppointmentSlotOption) => void;
}

const SLOT_PICKER_WINDOW_DAYS = 7;
const DAY_PERIODS = ["morning", "afternoon", "evening"] as const;

type DayPeriod = (typeof DAY_PERIODS)[number];

function getDayPeriod(startTime: string): DayPeriod {
  const hour = Number(startTime.split(":")[0] ?? "0");

  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";

  return "evening";
}

function parseDateKeyToUtc(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(Date.UTC(year, (month ?? 1) - 1, day));
}

function formatWeekdayShort(dateKey: string): string {
  return parseDateKeyToUtc(dateKey).toLocaleDateString(undefined, {
    weekday: "short",
    timeZone: "UTC"
  });
}

function getDayNumber(dateKey: string): string {
  return String(Number(dateKey.split("-")[2]));
}

function formatWeekRange(startDateKey: string, endDateKey: string): string {
  const start = parseDateKeyToUtc(startDateKey);
  const end = parseDateKeyToUtc(endDateKey);
  const startStr = start.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC"
  });
  const endStr = end.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC"
  });

  return `${startStr} – ${endStr}`;
}

function getGmtOffset(timeZone: string, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortOffset"
    }).formatToParts(now);
    const offset = parts.find((part) => part.type === "timeZoneName")?.value ?? "";

    return offset.replace(/^GMT/, "") || "+0:00";
  } catch {
    return "";
  }
}

const PERIOD_ICONS: Record<DayPeriod, typeof SunriseIcon> = {
  morning: SunriseIcon,
  afternoon: Sun01Icon,
  evening: SunsetIcon
};

function getPeriodLabel(period: DayPeriod): string {
  if (period === "morning") return m.appointment_slot_picker_morning();
  if (period === "afternoon") return m.appointment_slot_picker_afternoon();

  return m.appointment_slot_picker_evening();
}

export function AppointmentSlotPicker({
  isLoading,
  slotsByDate,
  selectedDate,
  selectedStartTime,
  timeZone,
  onSelect
}: AppointmentSlotPickerProps) {
  const todayDateKey = useMemo(() => getZonedDateKey(new Date(), timeZone), [timeZone]);
  const lastAvailableDateKey = useMemo(() => {
    const keys = [...slotsByDate.keys()].sort();

    return keys[keys.length - 1] ?? todayDateKey;
  }, [slotsByDate, todayDateKey]);
  const firstAvailableDateKey = useMemo(() => {
    const keys = [...slotsByDate.keys()].sort();

    return keys[0] ?? todayDateKey;
  }, [slotsByDate, todayDateKey]);

  const [weekStartDateKey, setWeekStartDateKey] = useState(todayDateKey);
  const [viewDateKey, setViewDateKey] = useState<string>(selectedDate || "");

  // Reset week and view when the data set changes (different offering/appointment)
  useEffect(() => {
    if (slotsByDate.size === 0) {
      return;
    }

    setWeekStartDateKey((current) => {
      if (current >= todayDateKey && current <= lastAvailableDateKey) {
        return current;
      }

      return todayDateKey;
    });
  }, [firstAvailableDateKey, lastAvailableDateKey, slotsByDate, todayDateKey]);

  useEffect(() => {
    if (selectedDate) {
      setViewDateKey(selectedDate);
    }
  }, [selectedDate]);

  const weekDays = useMemo(
    () =>
      Array.from({ length: SLOT_PICKER_WINDOW_DAYS }, (_, idx) => {
        const dateKey = addDaysToDateKey(weekStartDateKey, idx);

        return {
          dateKey,
          weekday: formatWeekdayShort(dateKey),
          day: getDayNumber(dateKey),
          hasSlots: slotsByDate.has(dateKey),
          isPast: dateKey < todayDateKey
        };
      }),
    [slotsByDate, todayDateKey, weekStartDateKey]
  );

  const weekEndDateKey = weekDays[weekDays.length - 1]?.dateKey ?? weekStartDateKey;
  const canGoPrev = weekStartDateKey > todayDateKey;
  const canGoNext = weekEndDateKey < lastAvailableDateKey;

  // Effective viewed day: stays in current week if possible
  const effectiveViewDateKey = useMemo(() => {
    if (viewDateKey && weekDays.some((day) => day.dateKey === viewDateKey)) {
      return viewDateKey;
    }

    return (
      weekDays.find((day) => day.hasSlots)?.dateKey ?? weekDays[0]?.dateKey ?? weekStartDateKey
    );
  }, [viewDateKey, weekDays, weekStartDateKey]);

  const visibleSlots = useMemo(
    () => slotsByDate.get(effectiveViewDateKey) ?? [],
    [slotsByDate, effectiveViewDateKey]
  );
  const slotsByPeriod = useMemo(() => {
    const grouped: Record<DayPeriod, AppointmentSlotOption[]> = {
      morning: [],
      afternoon: [],
      evening: []
    };

    for (const slot of visibleSlots) {
      grouped[getDayPeriod(slot.startTime)].push(slot);
    }

    return grouped;
  }, [visibleSlots]);

  const gmtOffset = useMemo(() => getGmtOffset(timeZone), [timeZone]);

  function handleWeekNav(direction: -1 | 1) {
    setWeekStartDateKey((current) => {
      const next = addDaysToDateKey(current, SLOT_PICKER_WINDOW_DAYS * direction);

      if (direction === -1 && next < todayDateKey) {
        return todayDateKey;
      }

      return next;
    });
  }

  if (isLoading) {
    return (
      <p className="rounded-2xl bg-popup-muted px-4 py-4 text-sm text-popup-text-muted">
        {m.appointment_reschedule_slots_loading()}
      </p>
    );
  }

  if (slotsByDate.size === 0) {
    return (
      <p className="rounded-2xl bg-popup-muted px-4 py-4 text-sm text-popup-text-muted">
        {m.appointment_reschedule_slots_empty()}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 border-b border-popup-muted pb-4">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => handleWeekNav(-1)}
            aria-label={m.appointment_slot_picker_prev_week()}
            className={cn(
              "flex size-9 items-center justify-center rounded-xl corner-superellipse/1.25 text-popup-foreground transition-colors",
              canGoPrev
                ? "cursor-pointer bg-popup-muted hover:bg-popup-muted/70"
                : "cursor-not-allowed opacity-40"
            )}
          >
            <Icon icon={ArrowLeft01Icon} className="size-4" />
          </button>

          <p className="text-sm font-semibold text-popup-foreground">
            {formatWeekRange(weekStartDateKey, weekEndDateKey)}
          </p>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => handleWeekNav(1)}
            aria-label={m.appointment_slot_picker_next_week()}
            className={cn(
              "flex size-9 items-center justify-center rounded-xl corner-superellipse/1.25 border border-popup-muted text-popup-foreground transition-colors",
              canGoNext ? "cursor-pointer hover:bg-popup-muted/40" : "cursor-not-allowed opacity-40"
            )}
          >
            <Icon icon={ArrowRight01Icon} className="size-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day) => {
            const isSelected = day.dateKey === effectiveViewDateKey;
            const disabled = !day.hasSlots || day.isPast;

            return (
              <button
                key={day.dateKey}
                type="button"
                disabled={disabled}
                onClick={() => setViewDateKey(day.dateKey)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-center transition-colors corner-superellipse/1.25",
                  isSelected
                    ? "bg-popup-foreground text-popup-background"
                    : disabled
                      ? "cursor-not-allowed text-popup-text-muted/40"
                      : "cursor-pointer text-popup-foreground hover:bg-popup-muted/50"
                )}
              >
                <span
                  className={cn(
                    "text-xs font-medium",
                    isSelected
                      ? "text-popup-background/70"
                      : disabled
                        ? "text-popup-text-muted/40"
                        : "text-popup-text-muted"
                  )}
                >
                  {day.weekday}
                </span>
                <span className="text-lg font-semibold leading-none">{day.day}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-popup-text-muted">
        {m.appointment_slot_picker_time_zone({
          timeZone,
          offset: gmtOffset
        })}
      </p>

      {visibleSlots.length === 0 ? (
        <p className="rounded-2xl bg-popup-muted px-4 py-4 text-sm text-popup-text-muted">
          {m.appointment_slot_picker_day_empty()}
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {DAY_PERIODS.map((period) => {
            const periodSlots = slotsByPeriod[period];

            if (periodSlots.length === 0) {
              return null;
            }

            return (
              <div key={period} className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2 text-popup-foreground">
                  <Icon icon={PERIOD_ICONS[period]} className="size-5" />
                  <span className="text-sm font-semibold">{getPeriodLabel(period)}</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {periodSlots.map((slot) => {
                    const isSelected =
                      slot.date === selectedDate && slot.startTime === selectedStartTime;

                    return (
                      <button
                        key={`${slot.date}-${slot.startTime}`}
                        type="button"
                        onClick={() => onSelect(slot)}
                        className={cn(
                          "min-w-[88px] rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-colors corner-superellipse/1.25",
                          isSelected
                            ? "border-popup-foreground bg-popup-foreground text-popup-background"
                            : "cursor-pointer border-popup-muted bg-transparent text-popup-foreground hover:bg-popup-muted/40"
                        )}
                      >
                        {slot.startTime}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
