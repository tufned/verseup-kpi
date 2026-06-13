import { Delete02Icon } from "@hugeicons/core-free-icons";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { TimeCombobox } from "~/shared/ui/components/time-combobox";
import { m } from "~/paraglide/messages";

export const WEEKDAY_OPTIONS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" }
];

interface WeekdayTimeRowProps {
  weekday: number;
  startTime: string;
  onWeekdayChange: (weekday: number) => void;
  onStartTimeChange: (startTime: string) => void;
  onRemove?: () => void;
  invalid?: boolean;
  errorMessage?: string;
}

export function WeekdayTimeRow({
  weekday,
  startTime,
  onWeekdayChange,
  onStartTimeChange,
  onRemove,
  invalid,
  errorMessage
}: WeekdayTimeRowProps) {
  const layoutClass = onRemove
    ? "grid grid-cols-[1fr_1fr_auto] items-start gap-2"
    : "grid grid-cols-2 items-start gap-2";

  return (
    <div className={layoutClass}>
      <Select value={String(weekday)} onValueChange={(value) => onWeekdayChange(Number(value))}>
        <SelectTrigger variant="dark">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {WEEKDAY_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={String(option.value)}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex flex-col gap-1">
        <TimeCombobox
          value={startTime}
          onChange={onStartTimeChange}
          placeholder={m.appointment_dialog_time_placeholder()}
          invalid={invalid}
        />
        {errorMessage && <p className="text-xs text-destructive">{errorMessage}</p>}
      </div>

      {onRemove && (
        <Button
          type="button"
          size="icon-sm"
          variant="ghost-dark"
          onClick={onRemove}
          aria-label={m.common_remove()}
        >
          <Icon icon={Delete02Icon} size={16} />
        </Button>
      )}
    </div>
  );
}
