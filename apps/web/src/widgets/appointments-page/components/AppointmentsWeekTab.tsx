import type {
  AppointmentAvailabilityBlockDto,
  AppointmentCancelDto,
  AppointmentDto,
  AppointmentMutationScope,
  AppointmentRescheduleDto,
  AppointmentStaffSummaryDto,
  WorkingHourOverrideDto,
  WorkingHourWindowDto,
  WorkingHourDto
} from "@verseup/core";
import "../styles/appointments-page.css";
import {
  Add01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Delete02Icon,
  PencilEdit02Icon,
  UserGroupIcon,
  ViewIcon,
  ViewOffSlashIcon
} from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AppointmentCard,
  buildAvailabilitySlotOptions,
  groupAppointmentsByZonedDay
} from "~/entities/appointment";
import { StaffAvatar } from "~/entities/staff";
import { m } from "~/paraglide/messages";
import {
  formatZonedDayHeader,
  formatZonedTimeRange,
  formatZonedWeekRange,
  getZonedWeekdayNumber,
  isSameZonedDay,
  toZonedDateKey
} from "~/shared/lib/time-zone";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Loader } from "~/shared/ui/components/loader";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";
import { TimeCombobox } from "~/shared/ui/components/time-combobox";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";
import { cn } from "~/shared/lib/utils/cn";

export type StaffFilter = "all" | "unassigned" | number;

interface AppointmentsWeekTabProps {
  appointments: AppointmentDto[];
  availabilityBlocks?: AppointmentAvailabilityBlockDto[];
  cancellationPolicyHours: number | null;
  isLoading: boolean;
  isSavingWorkingHourOverride?: boolean;
  minimumAppointmentDurationMinutes?: number | null;
  selectedWeekStart: Date;
  staffFilter?: StaffFilter;
  onStaffFilterChange?: (filter: StaffFilter) => void;
  showStaffAssignments?: boolean;
  showStaffFilter?: boolean;
  displayMode?: "default" | "publicClient" | "publicStaff";
  showInactive: boolean;
  timeZone: string;
  today: Date;
  workingHourOverrides?: WorkingHourOverrideDto[];
  workingHours?: WorkingHourDto[];
  weekDays: Date[];
  previousDisabled?: boolean;
  nextDisabled?: boolean;
  onPreviousWeek: () => void;
  onNextWeek: () => void;
  onCreateAppointment: (date?: string, startTime?: string) => void;
  onShowInactiveChange: (showInactive: boolean) => void;
  onWorkingHourOverridesChange?: (
    nextWorkingHourOverrides: WorkingHourOverrideDto[]
  ) => Promise<void>;
  onAppointmentClick: (id: number) => void;
  onCancel: (id: number, payload?: AppointmentCancelDto) => Promise<void>;
  onUncancel: (id: number) => Promise<void>;
  onComplete: (id: number) => Promise<void>;
  onDelete: (id: number, scope?: AppointmentMutationScope) => Promise<void>;
  onReschedule: (id: number, payload: AppointmentRescheduleDto) => Promise<void>;
  onUndoCharge: (id: number) => Promise<void>;
  onUncomplete: (id: number) => Promise<void>;
}

export function AppointmentsWeekTab({
  appointments,
  availabilityBlocks,
  cancellationPolicyHours,
  isLoading,
  isSavingWorkingHourOverride,
  minimumAppointmentDurationMinutes,
  selectedWeekStart,
  staffFilter: controlledStaffFilter,
  onStaffFilterChange,
  showStaffAssignments = true,
  showStaffFilter = true,
  displayMode = "default",
  showInactive,
  timeZone,
  today,
  workingHourOverrides,
  workingHours,
  weekDays,
  previousDisabled,
  nextDisabled,
  onPreviousWeek,
  onNextWeek,
  onCreateAppointment,
  onShowInactiveChange,
  onWorkingHourOverridesChange,
  onAppointmentClick,
  onCancel,
  onUncancel,
  onComplete,
  onDelete,
  onReschedule,
  onUndoCharge,
  onUncomplete
}: AppointmentsWeekTabProps) {
  const [editingWorkingHoursDay, setEditingWorkingHoursDay] = useState<Date | null>(null);
  const [internalStaffFilter, setInternalStaffFilter] = useState<StaffFilter>("all");
  const staffFilter = controlledStaffFilter ?? internalStaffFilter;
  const setStaffFilter = useCallback(
    (filter: StaffFilter) => {
      if (onStaffFilterChange) {
        onStaffFilterChange(filter);
      } else {
        setInternalStaffFilter(filter);
      }
    },
    [onStaffFilterChange]
  );
  useEffect(() => {
    if (!showStaffFilter && staffFilter !== "all") {
      setStaffFilter("all");
    }
  }, [showStaffFilter, staffFilter, setStaffFilter]);
  const staffOptions = useMemo(() => {
    const byId = new Map<number, AppointmentStaffSummaryDto>();
    let hasUnassigned = false;

    for (const appointment of appointments) {
      if (appointment.staff) {
        byId.set(appointment.staff.id, appointment.staff);
      } else {
        hasUnassigned = true;
      }
    }

    return {
      staff: [...byId.values()].sort((left, right) => left.name.localeCompare(right.name)),
      hasUnassigned
    };
  }, [appointments]);
  const filteredAppointments = useMemo(() => {
    if (!showStaffFilter || staffFilter === "all") {
      return appointments;
    }

    if (staffFilter === "unassigned") {
      return appointments.filter((appointment) => appointment.staff === null);
    }

    return appointments.filter((appointment) => appointment.staff?.id === staffFilter);
  }, [appointments, showStaffFilter, staffFilter]);
  const appointmentsByDay = useMemo(
    () => groupAppointmentsByZonedDay(filteredAppointments, timeZone),
    [filteredAppointments, timeZone]
  );
  const availabilityBlocksByDay = useMemo(() => {
    const grouped = new Map<string, AppointmentAvailabilityBlockDto[]>();

    for (const block of availabilityBlocks ?? []) {
      const dateKey = toZonedDateKey(block.startsAt, timeZone);
      const existing = grouped.get(dateKey);

      if (existing) {
        existing.push(block);
      } else {
        grouped.set(dateKey, [block]);
      }
    }

    return grouped;
  }, [availabilityBlocks, timeZone]);
  const canEditWorkingHours = Boolean(
    workingHours && workingHourOverrides && onWorkingHourOverridesChange
  );
  const editWorkingHoursLabel = `${m.common_edit()} · ${m.settings_working_hours_title()}`;
  const selectedStaff =
    typeof staffFilter === "number"
      ? staffOptions.staff.find((staff) => staff.id === staffFilter)
      : undefined;
  const staffFilterButtonLabel =
    staffFilter === "unassigned"
      ? m.appointment_filter_staff_unassigned()
      : (selectedStaff?.name ?? m.appointment_filter_staff_label());

  return (
    <>
      <div className="flex items-center justify-between flex-wrap-reverse px-appointments-page pb-6 gap-6">
        <div className="flex items-center rounded-full border border-input h-full">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onPreviousWeek}
            disabled={previousDisabled}
            className="rounded-full disabled:text-text-tertiary"
          >
            <Icon icon={ArrowLeft01Icon} size={16} />
          </Button>
          <span className="text-sm text-foreground px-1">
            {formatZonedWeekRange(selectedWeekStart, timeZone)}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onNextWeek}
            disabled={nextDisabled}
            className="rounded-full disabled:text-text-tertiary"
          >
            <Icon icon={ArrowRight01Icon} size={16} />
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-pressed={!showInactive}
                  aria-label={
                    showInactive ? m.appointment_hide_inactive() : m.appointment_show_inactive()
                  }
                  onClick={() => onShowInactiveChange(!showInactive)}
                  className={cn(
                    !showInactive && "border-accent/50 bg-accent/12 text-accent hover:bg-accent/18"
                  )}
                >
                  <Icon icon={showInactive ? ViewOffSlashIcon : ViewIcon} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {showInactive ? m.appointment_hide_inactive() : m.appointment_show_inactive()}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {showStaffFilter && staffOptions.staff.length > 0 && (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  aria-label={m.appointment_filter_staff_label()}
                  className={cn(
                    "max-w-[14rem]",
                    staffFilter !== "all" &&
                      "border-accent/50 bg-accent/12 text-accent hover:bg-accent/18"
                  )}
                >
                  {selectedStaff ? (
                    <StaffAvatar
                      avatar={selectedStaff.avatar}
                      name={selectedStaff.name}
                      className="size-5 bg-white"
                    />
                  ) : (
                    <Icon icon={UserGroupIcon} size={18} />
                  )}
                  <span className="truncate">{staffFilterButtonLabel}</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-64 p-3">
                <p className="px-2 pb-1 text-xs font-semibold text-popup-text-muted">
                  {m.appointment_filter_staff_label()}
                </p>
                <StaffFilterOption
                  active={staffFilter === "all"}
                  label={m.appointment_filter_staff_all()}
                  onSelect={() => setStaffFilter("all")}
                />
                {staffOptions.staff.map((staff) => (
                  <StaffFilterOption
                    key={staff.id}
                    active={staffFilter === staff.id}
                    label={staff.name}
                    staff={staff}
                    onSelect={() => setStaffFilter(staff.id)}
                  />
                ))}
                {staffOptions.hasUnassigned && (
                  <StaffFilterOption
                    active={staffFilter === "unassigned"}
                    label={m.appointment_filter_staff_unassigned()}
                    onSelect={() => setStaffFilter("unassigned")}
                  />
                )}
              </PopoverContent>
            </Popover>
          )}

          <Button onClick={() => onCreateAppointment()}>
            <Icon icon={Add01Icon} />
            {m.appointment_new()}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center px-8 py-8">
          <Loader size="lg" />
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto overflow-y-auto px-appointments-page pb-8">
          <div
            className="grid min-h-full w-[300px] min-w-[300px] max-w-[300px] gap-12"
            style={{ gridTemplateColumns: `repeat(${weekDays.length + 1}, minmax(300px, 1fr))` }}
          >
            {weekDays.map((day) => {
              const isToday = isSameZonedDay(day, today, timeZone);
              const dateKey = toZonedDateKey(day, timeZone);
              const dayAppointments = appointmentsByDay.get(dateKey) ?? [];
              const dayAvailabilityBlocks = availabilityBlocksByDay.get(dateKey) ?? [];
              const dayItems = [
                ...dayAvailabilityBlocks.map((block, index) => ({
                  id: `availability-${dateKey}-${index}`,
                  kind: "availability" as const,
                  startsAt: new Date(block.startsAt),
                  block
                })),
                ...dayAppointments.map((appointment) => ({
                  id: `appointment-${appointment.id}`,
                  kind: "appointment" as const,
                  startsAt: new Date(appointment.startsAt),
                  appointment
                }))
              ].sort((left, right) => left.startsAt.getTime() - right.startsAt.getTime());
              const { weekday, day: dayNumber, month } = formatZonedDayHeader(day, timeZone);

              return (
                <div key={dateKey} className="flex flex-col gap-3 group">
                  <div className="sticky top-0 z-20 isolate">
                    <div className="relative flex items-center gap-2 bg-background ring-2 ring-background pb-2 pt-1">
                      <div className="flex min-w-0 items-baseline gap-1.5">
                        {isToday && (
                          <span className="font-semibold tracking-wide text-text-secondary">
                            {m.appointment_week_today()},
                          </span>
                        )}
                        <span className="font-semibold text-primary pr-1">{weekday}</span>
                        <span className="text-sm text-text-secondary">
                          {dayNumber} {month}
                        </span>
                      </div>

                      {canEditWorkingHours && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                title={editWorkingHoursLabel}
                                aria-label={editWorkingHoursLabel}
                                className="text-text-secondary hover:text-primary"
                                onClick={() => setEditingWorkingHoursDay(day)}
                              >
                                <Icon icon={PencilEdit02Icon} size={14} />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top">{editWorkingHoursLabel}</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  </div>

                  {dayItems.map((item) =>
                    item.kind === "availability" ? (
                      <AppointmentFreeSlotsCard
                        key={item.id}
                        block={item.block}
                        minimumAppointmentDurationMinutes={minimumAppointmentDurationMinutes}
                        timeZone={timeZone}
                        onCreateAppointment={onCreateAppointment}
                      />
                    ) : (
                      <AppointmentCard
                        key={item.appointment.id}
                        appointment={item.appointment}
                        cancellationPolicyHours={cancellationPolicyHours}
                        onCancel={onCancel}
                        onUncancel={onUncancel}
                        onComplete={onComplete}
                        onDelete={onDelete}
                        onReschedule={onReschedule}
                        onUndoCharge={onUndoCharge}
                        onUncomplete={onUncomplete}
                        onClick={onAppointmentClick}
                        timeZone={timeZone}
                        displayMode={displayMode}
                        showStaffAssignment={showStaffAssignments}
                      />
                    )
                  )}
                </div>
              );
            })}
            <div className="w-24 h-20"></div>
          </div>
        </div>
      )}

      {editingWorkingHoursDay &&
        workingHours &&
        workingHourOverrides &&
        onWorkingHourOverridesChange && (
          <DayWorkingHoursDialog
            day={editingWorkingHoursDay}
            workingHours={workingHours}
            workingHourOverrides={workingHourOverrides}
            isSaving={isSavingWorkingHourOverride}
            timeZone={timeZone}
            onOpenChange={(open) => {
              if (!open) {
                setEditingWorkingHoursDay(null);
              }
            }}
            onSave={onWorkingHourOverridesChange}
          />
        )}
    </>
  );
}

interface StaffFilterOptionProps {
  active: boolean;
  label: string;
  staff?: AppointmentStaffSummaryDto;
  onSelect: () => void;
}

function StaffFilterOption({ active, label, staff, onSelect }: StaffFilterOptionProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm text-popup-foreground transition-colors hover:bg-popup-muted ${
        active ? "bg-popup-muted" : ""
      }`}
    >
      {staff ? (
        <StaffAvatar avatar={staff.avatar} name={staff.name} className="size-5 bg-white" />
      ) : null}
      <span className="min-w-0 truncate">{label}</span>
    </button>
  );
}

const DEFAULT_WORKING_HOURS_START_TIME = "09:00";
const DEFAULT_WORKING_HOURS_END_TIME = "17:00";
const MAX_WORKING_HOUR_OVERRIDES = 366;
const MAX_WORKING_HOUR_WINDOWS_PER_DAY = 28;

function timeToMinutes(value: string): number {
  const [hours = 0, minutes = 0] = value.split(":").map(Number);

  return hours * 60 + minutes;
}

function sortWorkingHourWindows(windows: WorkingHourWindowDto[]): WorkingHourWindowDto[] {
  return [...windows].sort((left, right) => left.startTime.localeCompare(right.startTime));
}

function getWorkingHourOverrideForDate(
  workingHourOverrides: WorkingHourOverrideDto[],
  date: string
): WorkingHourOverrideDto | undefined {
  return workingHourOverrides.find((override) => override.date === date);
}

function getDefaultWorkingHourWindows(
  workingHours: WorkingHourDto[],
  day: Date,
  timeZone: string
): WorkingHourWindowDto[] {
  return sortWorkingHourWindows(
    workingHours
      .filter((window) => window.weekday === getZonedWeekdayNumber(day, timeZone))
      .map(({ startTime, endTime }) => ({ startTime, endTime }))
  );
}

function replaceWorkingHourOverrideForDate(
  workingHourOverrides: WorkingHourOverrideDto[],
  date: string,
  windows: WorkingHourWindowDto[]
): WorkingHourOverrideDto[] {
  return [
    ...workingHourOverrides.filter((override) => override.date !== date),
    {
      date,
      windows: sortWorkingHourWindows(windows)
    }
  ].sort((left, right) => left.date.localeCompare(right.date));
}

function removeWorkingHourOverrideForDate(
  workingHourOverrides: WorkingHourOverrideDto[],
  date: string
): WorkingHourOverrideDto[] {
  return workingHourOverrides.filter((override) => override.date !== date);
}

function formatWorkingHoursDayLabel(day: Date, timeZone: string): string {
  const { weekday, day: dayNumber, month } = formatZonedDayHeader(day, timeZone);

  return `${weekday}, ${dayNumber} ${month}`;
}

interface DayWorkingHoursDialogProps {
  day: Date;
  workingHours: WorkingHourDto[];
  workingHourOverrides: WorkingHourOverrideDto[];
  isSaving?: boolean;
  timeZone: string;
  onOpenChange: (open: boolean) => void;
  onSave: (nextWorkingHourOverrides: WorkingHourOverrideDto[]) => Promise<void>;
}

function DayWorkingHoursDialog({
  day,
  workingHours,
  workingHourOverrides,
  isSaving,
  timeZone,
  onOpenChange,
  onSave
}: DayWorkingHoursDialogProps) {
  const date = toZonedDateKey(day, timeZone);
  const dateOverride = useMemo(
    () => getWorkingHourOverrideForDate(workingHourOverrides, date),
    [date, workingHourOverrides]
  );
  const hasExplicitOverride = Boolean(dateOverride);
  const initialWindows = useMemo(
    () =>
      dateOverride
        ? sortWorkingHourWindows(dateOverride.windows)
        : getDefaultWorkingHourWindows(workingHours, day, timeZone),
    [dateOverride, day, timeZone, workingHours]
  );
  const [windows, setWindows] = useState<WorkingHourWindowDto[]>(initialWindows);
  const hasInvalidWindows = windows.some(
    (window) => timeToMinutes(window.startTime) >= timeToMinutes(window.endTime)
  );
  const hasChanges = JSON.stringify(windows) !== JSON.stringify(initialWindows);
  const hasReachedOverrideLimit =
    !hasExplicitOverride && workingHourOverrides.length >= MAX_WORKING_HOUR_OVERRIDES;
  const hasReachedDayWindowLimit = windows.length >= MAX_WORKING_HOUR_WINDOWS_PER_DAY;

  useEffect(() => {
    setWindows(initialWindows);
  }, [initialWindows]);

  function updateWindow(index: number, patch: Partial<WorkingHourWindowDto>) {
    setWindows((current) =>
      current.map((window, currentIndex) =>
        currentIndex === index
          ? {
              ...window,
              ...patch
            }
          : window
      )
    );
  }

  function removeWindow(index: number) {
    setWindows((current) => current.filter((_, currentIndex) => currentIndex !== index));
  }

  function addWindow() {
    setWindows((current) => [
      ...current,
      {
        startTime: DEFAULT_WORKING_HOURS_START_TIME,
        endTime: DEFAULT_WORKING_HOURS_END_TIME
      }
    ]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving || hasInvalidWindows || hasReachedOverrideLimit || !hasChanges) {
      return;
    }

    try {
      await onSave(replaceWorkingHourOverrideForDate(workingHourOverrides, date, windows));
      onOpenChange(false);
    } catch {
      return;
    }
  }

  async function handleRemoveOverride() {
    if (isSaving || !hasExplicitOverride) {
      return;
    }

    try {
      await onSave(removeWorkingHourOverrideForDate(workingHourOverrides, date));
      onOpenChange(false);
    } catch {
      return;
    }
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 p-8 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">
            {m.settings_working_hours_title()}
          </DialogTitle>
          <DialogDescription className="text-sm font-medium text-popup-text-muted">
            {formatWorkingHoursDayLabel(day, timeZone)}
          </DialogDescription>
        </DialogHeader>

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-3">
            {windows.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-popup-muted px-4 py-4 text-sm text-popup-text-muted">
                {m.settings_working_hours_empty()}
              </p>
            ) : (
              windows.map((window, index) => {
                const isInvalid = timeToMinutes(window.startTime) >= timeToMinutes(window.endTime);

                return (
                  <div
                    key={`${date}-${window.startTime}-${window.endTime}-${index}`}
                    className="grid grid-cols-[1fr_1fr_auto] items-end gap-2"
                  >
                    <label className="flex min-w-0 flex-col gap-1.5">
                      <span className="text-xs font-semibold text-popup-text-muted">
                        {m.settings_working_hours_start_label()}
                      </span>
                      <TimeCombobox
                        value={window.startTime}
                        onChange={(startTime) => updateWindow(index, { startTime })}
                        placeholder={DEFAULT_WORKING_HOURS_START_TIME}
                        className="max-w-none"
                        invalid={isInvalid}
                      />
                    </label>

                    <label className="flex min-w-0 flex-col gap-1.5">
                      <span className="text-xs font-semibold text-popup-text-muted">
                        {m.settings_working_hours_end_label()}
                      </span>
                      <TimeCombobox
                        value={window.endTime}
                        onChange={(endTime) => updateWindow(index, { endTime })}
                        placeholder={DEFAULT_WORKING_HOURS_END_TIME}
                        className="max-w-none"
                        invalid={isInvalid}
                      />
                    </label>

                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost-dark"
                      onClick={() => removeWindow(index)}
                      aria-label={m.settings_working_hours_remove()}
                    >
                      <Icon icon={Delete02Icon} size={16} />
                    </Button>
                  </div>
                );
              })
            )}
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline-dark"
            onClick={addWindow}
            disabled={hasReachedDayWindowLimit}
            className="self-start"
          >
            <Icon icon={Add01Icon} size={16} />
            {m.settings_working_hours_add()}
          </Button>

          <DialogFooter className="pt-1">
            {hasExplicitOverride && (
              <Button type="button" variant="outline-dark" onClick={handleRemoveOverride}>
                {m.common_remove()}
              </Button>
            )}
            <Button type="button" variant="outline-dark" onClick={() => onOpenChange(false)}>
              {m.common_cancel()}
            </Button>
            <Button
              type="submit"
              disabled={isSaving || hasInvalidWindows || hasReachedOverrideLimit || !hasChanges}
            >
              {isSaving ? m.common_saving() : m.common_save()}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface AppointmentFreeSlotsCardProps {
  block: AppointmentAvailabilityBlockDto;
  minimumAppointmentDurationMinutes?: number | null;
  timeZone: string;
  onCreateAppointment: (date?: string, startTime?: string) => void;
}

function AppointmentFreeSlotsCard({
  block,
  minimumAppointmentDurationMinutes,
  timeZone,
  onCreateAppointment
}: AppointmentFreeSlotsCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const slots =
    minimumAppointmentDurationMinutes === null || minimumAppointmentDurationMinutes === undefined
      ? []
      : buildAvailabilitySlotOptions([block], minimumAppointmentDurationMinutes, 30, timeZone);
  const blockStartsAt = new Date(block.startsAt);
  const blockEndsAt = new Date(block.endsAt);

  if (slots.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3 rounded-[28px] border border-dashed border-input bg-background px-3.5 py-3.5 corner-superellipse/1.5">
      <button
        type="button"
        aria-expanded={isExpanded}
        className="flex w-full items-start justify-between gap-3 text-left"
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold text-primary">
            {m.appointment_week_free_block_title()}
          </p>
          <p className="mt-1 text-xs font-medium text-text-secondary">
            {formatZonedTimeRange(blockStartsAt, blockEndsAt, timeZone)}
          </p>
        </div>
        <span
          className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-background-secondary hover:bg-background-secondary-hover py-2 pl-3.5 pr-2.5 text-xs font-semibold text-text-secondary"
          onClick={() => setIsExpanded((current) => !current)}
        >
          {m.appointment_week_free_block_slots({ count: slots.length })}
          <Icon
            icon={ArrowRight01Icon}
            size={14}
            className={`shrink-0 transition-all ${isExpanded ? "rotate-90" : ""}`}
          />
        </span>
      </button>

      {isExpanded && (
        <div className="flex flex-wrap gap-2">
          {slots.map((slot) => {
            return (
              <button
                key={`${slot.date}-${slot.startTime}`}
                type="button"
                onClick={() => onCreateAppointment(slot.date, slot.startTime)}
                className="cursor-pointer rounded-full bg-background-secondary px-2.5 py-1.5 text-xs font-semibold text-text-secondary transition-all hover:bg-background-secondary-hover hover:text-primary border border-input"
              >
                {slot.startTime}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
