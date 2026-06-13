import type { AppointmentWeekdayTimeDto } from "@verseup/core";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { TimeCombobox } from "~/shared/ui/components/time-combobox";
import { WEEKDAY_OPTIONS } from "./WeekdayTimeRow";

export type RecurringWeekdayTimePickerChangeReason = "toggle" | "time";

interface RecurringWeekdayTimePickerProps {
  value: AppointmentWeekdayTimeDto[];
  onChange: (
    value: AppointmentWeekdayTimeDto[],
    reason?: RecurringWeekdayTimePickerChangeReason
  ) => void;
  getDefaultStartTime: (weekday: number) => string;
  getStartTimeError?: (weekday: number) => string | undefined;
  errorMessage?: string;
  stepMinutes?: number;
}

export function RecurringWeekdayTimePicker({
  value,
  onChange,
  getDefaultStartTime,
  getStartTimeError,
  errorMessage,
  stepMinutes
}: RecurringWeekdayTimePickerProps) {
  const selectedByWeekday = new Map(value.map((row) => [row.weekday, row]));
  const selectedRows = sortWeekdayTimes(value);

  function toggleWeekday(weekday: number) {
    if (selectedByWeekday.has(weekday)) {
      onChange(
        value.filter((row) => row.weekday !== weekday),
        "toggle"
      );
      return;
    }

    onChange(
      sortWeekdayTimes([...value, { weekday, startTime: getDefaultStartTime(weekday) }]),
      "toggle"
    );
  }

  function updateStartTime(weekday: number, startTime: string) {
    onChange(
      sortWeekdayTimes(value.map((row) => (row.weekday === weekday ? { ...row, startTime } : row))),
      "time"
    );
  }

  return (
    <div className="space-y-3 rounded-[16px] bg-popup-muted/50 p-3 corner-superellipse/1.125">
      <div className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold text-popup-text-muted">
          {m.appointment_weekdays_label()}
        </p>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAY_OPTIONS.map((option) => {
            const selected = selectedByWeekday.has(option.value);

            return (
              <Button
                key={option.value}
                type="button"
                size="xs"
                variant={selected ? "light" : "outline-dark"}
                onClick={() => toggleWeekday(option.value)}
                className="min-w-0 px-1.5"
              >
                {option.label}
              </Button>
            );
          })}
        </div>
      </div>

      {selectedRows.length > 0 && (
        <div className="space-y-2">
          {selectedRows.map((row) => {
            const error = getStartTimeError?.(row.weekday);

            return (
              <div key={row.weekday} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2">
                <div className="flex h-10 items-center rounded-xl bg-popup-muted px-3 text-sm font-semibold text-popup-foreground">
                  {getWeekdayLabel(row.weekday)}
                </div>
                <div className="flex flex-col gap-1">
                  <TimeCombobox
                    value={row.startTime}
                    onChange={(startTime) => updateStartTime(row.weekday, startTime)}
                    placeholder={m.appointment_dialog_time_placeholder()}
                    invalid={!!error}
                    stepMinutes={stepMinutes}
                  />
                  {error && <p className="text-xs text-destructive">{error}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {errorMessage && <p className="text-xs text-destructive">{errorMessage}</p>}
    </div>
  );
}

export function getWeekdayLabel(weekday: number): string {
  return WEEKDAY_OPTIONS.find((option) => option.value === weekday)?.label ?? "";
}

export function sortWeekdayTimes(value: AppointmentWeekdayTimeDto[]): AppointmentWeekdayTimeDto[] {
  const order = new Map(WEEKDAY_OPTIONS.map((option, index) => [option.value, index]));

  return [...value].sort((left, right) => {
    const leftOrder = order.get(left.weekday) ?? left.weekday;
    const rightOrder = order.get(right.weekday) ?? right.weekday;

    return leftOrder - rightOrder;
  });
}
