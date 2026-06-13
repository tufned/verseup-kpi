"use client";

import { formatZonedDate, fromZonedDateTime, toZonedDateKey } from "~/shared/lib/time-zone";
import { parseISODate, toISODate } from "~/shared/lib/utils/date.utils";
import { DatePicker } from "./date-picker";

interface ZonedDatePickerProps {
  dateKey: string;
  onDateKeyChange: (value: string) => void;
  timeZone: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  minInstant?: Date;
}

export function ZonedDatePicker({
  dateKey,
  onDateKeyChange,
  timeZone,
  placeholder,
  disabled,
  className,
  minInstant
}: ZonedDatePickerProps) {
  const minDate = minInstant ? parseISODate(toZonedDateKey(minInstant, timeZone)) : undefined;

  return (
    <DatePicker
      value={dateKey}
      onChange={onDateKeyChange}
      placeholder={placeholder}
      disabled={disabled}
      className={className}
      minDate={minDate}
      formatLabel={(date) => {
        const labelInstant = fromZonedDateTime(toISODate(date), "12:00", timeZone);

        return formatZonedDate(labelInstant, timeZone);
      }}
    />
  );
}
