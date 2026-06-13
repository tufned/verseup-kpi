import type { WorkingHourDto } from "@verseup/core";
import { Add01Icon, Copy01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { useMemo } from "react";
import { WEEKDAY_OPTIONS } from "~/entities/appointment/components/WeekdayTimeRow";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Button } from "~/shared/ui/components/button";
import { Checkbox } from "~/shared/ui/components/checkbox";
import { Icon } from "~/shared/ui/components/icon";
import { TimeCombobox } from "~/shared/ui/components/time-combobox";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";

interface WorkingHoursEditorProps {
  value: WorkingHourDto[];
  onChange: (next: WorkingHourDto[]) => void;
}

const DEFAULT_START_TIME = "09:00";
const DEFAULT_END_TIME = "17:00";
const TIME_INPUT_CLASS =
  "h-9 max-w-none border border-input bg-background-secondary text-foreground";
const TIME_INPUT_TEXT_CLASS = "placeholder:text-muted-foreground";

export function WorkingHoursEditor({ value, onChange }: WorkingHoursEditorProps) {
  const windowsByWeekday = useMemo(() => {
    const groupedWindows = new Map<number, Array<{ window: WorkingHourDto; index: number }>>();

    value.forEach((window, index) => {
      const currentWindows = groupedWindows.get(window.weekday) ?? [];
      groupedWindows.set(window.weekday, [...currentWindows, { window, index }]);
    });

    groupedWindows.forEach((windows) => {
      windows.sort((left, right) => left.window.startTime.localeCompare(right.window.startTime));
    });

    return groupedWindows;
  }, [value]);

  function updateWindow(index: number, patch: Partial<WorkingHourDto>) {
    const next = [...value];
    next[index] = {
      ...next[index],
      ...patch
    };
    onChange(next);
  }

  function removeWindow(index: number) {
    onChange(value.filter((_, currentIndex) => currentIndex !== index));
  }

  function addWindowForWeekday(weekday: number) {
    onChange([
      ...value,
      {
        weekday,
        startTime: DEFAULT_START_TIME,
        endTime: DEFAULT_END_TIME
      }
    ]);
  }

  function copyWindowsToActiveWeekdays(weekday: number) {
    const sourceWindows = windowsByWeekday.get(weekday) ?? [];

    if (sourceWindows.length === 0) {
      return;
    }

    const activeWeekdays = new Set(
      WEEKDAY_OPTIONS.map((option) => option.value).filter(
        (currentWeekday) => (windowsByWeekday.get(currentWeekday) ?? []).length > 0
      )
    );
    const unchangedWindows = value.filter((window) => !activeWeekdays.has(window.weekday));
    const copiedWindows = [...activeWeekdays].flatMap((currentWeekday) =>
      sourceWindows.map(({ window }) => ({
        weekday: currentWeekday,
        startTime: window.startTime,
        endTime: window.endTime
      }))
    );

    onChange([...unchangedWindows, ...copiedWindows]);
  }

  function setWeekdayEnabled(weekday: number, isEnabled: boolean) {
    if (isEnabled) {
      if ((windowsByWeekday.get(weekday) ?? []).length === 0) {
        addWindowForWeekday(weekday);
      }

      return;
    }

    onChange(value.filter((window) => window.weekday !== weekday));
  }

  return (
    <div className="overflow-hidden rounded-[22px] border border-input bg-background">
      <TooltipProvider>
        <div className="divide-y divide-input/70">
          {WEEKDAY_OPTIONS.map((option) => {
            const weekdayWindows = windowsByWeekday.get(option.value) ?? [];
            const isEnabled = weekdayWindows.length > 0;

            return (
              <div
                key={option.value}
                className={cn(
                  "grid gap-3 px-3 py-2.5 transition-colors sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:items-start",
                  isEnabled ? "bg-background" : "bg-background-secondary/45"
                )}
              >
                <div className="flex h-9 items-center gap-3">
                  <Checkbox
                    checked={isEnabled}
                    onCheckedChange={(checked) => setWeekdayEnabled(option.value, checked === true)}
                    aria-label={option.label}
                    className="size-5"
                  />
                  <span
                    className={cn(
                      "text-sm font-semibold",
                      isEnabled ? "text-foreground" : "text-text-secondary"
                    )}
                  >
                    {option.label}
                  </span>
                </div>

                {isEnabled ? (
                  <div className="space-y-2">
                    {weekdayWindows.map(({ window, index }, windowIndex) => (
                      <div
                        key={`${window.weekday}-${window.startTime}-${window.endTime}-${index}`}
                        className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_auto_auto] items-center gap-2"
                      >
                        <TimeCombobox
                          value={window.startTime}
                          onChange={(startTime) => updateWindow(index, { startTime })}
                          placeholder={DEFAULT_START_TIME}
                          className={TIME_INPUT_CLASS}
                          inputClassName={TIME_INPUT_TEXT_CLASS}
                        />

                        <span className="text-sm font-medium text-text-secondary">-</span>

                        <TimeCombobox
                          value={window.endTime}
                          onChange={(endTime) => updateWindow(index, { endTime })}
                          placeholder={DEFAULT_END_TIME}
                          className={TIME_INPUT_CLASS}
                          inputClassName={TIME_INPUT_TEXT_CLASS}
                        />

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              onClick={() => copyWindowsToActiveWeekdays(option.value)}
                              aria-label={m.settings_working_hours_apply_active_days()}
                            >
                              <Icon icon={Copy01Icon} size={16} />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            {m.settings_working_hours_apply_active_days()}
                          </TooltipContent>
                        </Tooltip>

                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => removeWindow(index)}
                          aria-label={m.settings_working_hours_remove()}
                        >
                          <Icon icon={Delete02Icon} size={16} />
                        </Button>

                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => addWindowForWeekday(option.value)}
                          aria-label={m.settings_working_hours_add_interval()}
                          className={cn(windowIndex !== weekdayWindows.length - 1 && "invisible")}
                        >
                          <Icon icon={Add01Icon} size={16} />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex h-9 items-center text-sm font-medium text-text-secondary">
                    {m.settings_working_hours_day_closed()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </TooltipProvider>
    </div>
  );
}
