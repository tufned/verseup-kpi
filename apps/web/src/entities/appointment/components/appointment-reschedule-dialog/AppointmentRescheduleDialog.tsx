import {
  doesCancellationPolicyApply,
  type AppointmentAvailabilityBlockDto,
  type AppointmentDto,
  type AppointmentWeekdayTimeDto
} from "@verseup/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { appointmentFormMapper } from "../../mappers/appointment-form.mapper";
import type { AppointmentRescheduleFormValues } from "../../types/appointment.types";
import { appointmentRescheduleFormSchema } from "../../validations/appointment-form.schema";
import { m } from "~/paraglide/messages";
import {
  buildAvailabilityRange,
  buildAvailabilitySlotOptions,
  buildBlockedTimeOptions,
  buildZonedDayRange,
  getAppointmentDurationMinutes
} from "../../lib/appointment-scheduling";
import { formatZonedDateWithWeekday, formatZonedTimeRange } from "~/shared/lib/time-zone";
import { Button } from "~/shared/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";
import { Textarea } from "~/shared/ui/components/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/shared/ui/components/tabs";
import { TimeCombobox } from "~/shared/ui/components/time-combobox";
import { ZonedDatePicker } from "~/shared/ui/components/zoned-date-picker";
import CancellationPolicyNotice from "./CancellationPolicyNotice";
import { fetchAppointments } from "../../service/appointment.service";
import { appointmentTabsListClassName, appointmentTabsTriggerClassName } from "../appointment-tabs";
import { AppointmentSlotPicker } from "../AppointmentSlotPicker";
import {
  RecurringWeekdayTimePicker,
  type RecurringWeekdayTimePickerChangeReason
} from "../RecurringWeekdayTimePicker";

interface AppointmentRescheduleDialogProps {
  appointment: AppointmentDto;
  cancellationPolicyHours: number | null;
  isLoading: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    values: ReturnType<typeof appointmentFormMapper.toRescheduleDto>
  ) => Promise<void> | void;
  open: boolean;
  availabilityMode?: "manual" | "slots";
  isRecurring?: boolean;
  loadAvailability?: (range: {
    from: Date;
    to: Date;
  }) => Promise<AppointmentAvailabilityBlockDto[]>;
  timeZone: string;
}

const RESCHEDULE_LOOKAHEAD_DAYS = 14;
const TIME_STEP_MINUTES = 15;

export function AppointmentRescheduleDialog({
  appointment,
  cancellationPolicyHours,
  isLoading,
  onOpenChange,
  onSubmit,
  open,
  availabilityMode = "manual",
  isRecurring = false,
  loadAvailability,
  timeZone
}: AppointmentRescheduleDialogProps) {
  const today = useMemo(() => buildAvailabilityRange(timeZone, 0).startsAt, [timeZone]);
  const isWithinCancellationPolicyWindow =
    cancellationPolicyHours !== null &&
    doesCancellationPolicyApply(new Date(appointment.startsAt), cancellationPolicyHours);
  const isCancellationPolicyApplied = appointment.cancellationPolicyApplied;
  const shouldOfferCancellationPolicy =
    isWithinCancellationPolicyWindow && !isCancellationPolicyApplied;
  const defaultValues = useMemo(
    () =>
      appointmentFormMapper.toRescheduleFormValues(
        appointment,
        isCancellationPolicyApplied || isWithinCancellationPolicyWindow,
        timeZone
      ),
    [appointment, isCancellationPolicyApplied, isWithinCancellationPolicyWindow, timeZone]
  );
  const originalDurationMinutes = useMemo(() => {
    return getAppointmentDurationMinutes(appointment.startsAt, appointment.endsAt);
  }, [appointment.endsAt, appointment.startsAt]);
  const durationMinutes = useMemo(() => {
    if (availabilityMode !== "slots") {
      return originalDurationMinutes;
    }

    const participantServiceDuration =
      appointment.participants[0]?.clientOffering.offering.duration;

    return appointment.offering.duration ?? participantServiceDuration ?? originalDurationMinutes;
  }, [
    appointment.offering.duration,
    appointment.participants,
    availabilityMode,
    originalDurationMinutes
  ]);
  const [availabilityBlocks, setAvailabilityBlocks] = useState<AppointmentAvailabilityBlockDto[]>(
    []
  );
  const [appointmentsForSelectedDate, setAppointmentsForSelectedDate] = useState<AppointmentDto[]>(
    []
  );
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    clearErrors,
    formState: { errors, isValid }
  } = useForm<AppointmentRescheduleFormValues>({
    resolver: zodResolver(appointmentRescheduleFormSchema),
    mode: "onChange",
    defaultValues
  });

  const currentDate = useWatch({
    control,
    name: "date"
  });
  const currentStartTime = useWatch({
    control,
    name: "startTime"
  });
  const currentScope = useWatch({
    control,
    name: "scope"
  });
  const currentRecurrenceWeekdayTimes = useWatch({
    control,
    name: "recurrenceWeekdayTimes"
  });
  const showRecurringScopeTabs = isRecurring && availabilityMode === "manual";

  useEffect(() => {
    if (!open) {
      return;
    }

    reset(defaultValues);
    setAppointmentsForSelectedDate([]);
  }, [defaultValues, open, reset]);

  useEffect(() => {
    if (!open || availabilityMode !== "manual" || !currentDate) {
      setAppointmentsForSelectedDate([]);
      return;
    }

    let cancelled = false;
    const { startsAt: from, endsAt: to } = buildZonedDayRange(currentDate, timeZone);

    void fetchAppointments(from, to)
      .then((appointments) => {
        if (!cancelled) {
          setAppointmentsForSelectedDate(appointments);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAppointmentsForSelectedDate([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [appointment.id, availabilityMode, currentDate, open, timeZone]);

  useEffect(() => {
    if (!open || availabilityMode !== "slots" || !loadAvailability) {
      return;
    }

    let cancelled = false;
    const { startsAt: from, endsAt: to } = buildAvailabilityRange(
      timeZone,
      RESCHEDULE_LOOKAHEAD_DAYS
    );
    setIsLoadingAvailability(true);

    loadAvailability({ from, to })
      .then((blocks) => {
        if (!cancelled) {
          setAvailabilityBlocks(blocks);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAvailabilityBlocks([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingAvailability(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [availabilityMode, loadAvailability, open, timeZone]);

  const hasScheduleChanges =
    currentScope === "thisAndFollowing" ||
    currentDate !== defaultValues.date ||
    currentStartTime !== defaultValues.startTime;
  const disabledTimeOptions = useMemo(() => {
    if (availabilityMode !== "manual" || !currentDate) return [];

    return buildBlockedTimeOptions(
      appointmentsForSelectedDate,
      currentDate,
      durationMinutes,
      TIME_STEP_MINUTES,
      timeZone,
      appointment.id
    );
  }, [
    appointment.id,
    appointmentsForSelectedDate,
    availabilityMode,
    currentDate,
    durationMinutes,
    timeZone
  ]);
  const slotOptions = useMemo(
    () => buildAvailabilitySlotOptions(availabilityBlocks, durationMinutes, 30, timeZone),
    [availabilityBlocks, durationMinutes, timeZone]
  );
  const slotsByDate = useMemo(() => {
    return slotOptions.reduce<Map<string, typeof slotOptions>>((accumulator, slot) => {
      const existing = accumulator.get(slot.date);

      if (existing) {
        existing.push(slot);
      } else {
        accumulator.set(slot.date, [slot]);
      }

      return accumulator;
    }, new Map());
  }, [slotOptions]);
  const selectedSlot = slotOptions.find(
    (slot) => slot.date === currentDate && slot.startTime === currentStartTime
  );

  async function handleFormSubmit(values: AppointmentRescheduleFormValues) {
    await onSubmit(appointmentFormMapper.toRescheduleDto(values, durationMinutes, timeZone));
  }

  function handleScopeChange(value: string) {
    setValue("scope", value === "thisAndFollowing" ? "thisAndFollowing" : "single", {
      shouldDirty: true
    });

    if (value === "thisAndFollowing") {
      clearErrors(["date", "startTime", "recurrenceWeekdayTimes"]);
    } else {
      clearErrors("recurrenceWeekdayTimes");
    }
  }

  function getDefaultFollowingStartTime() {
    return (
      currentStartTime ||
      defaultValues.startTime ||
      currentRecurrenceWeekdayTimes?.[0]?.startTime ||
      ""
    );
  }

  function getFollowingStartTimeError(weekday: number): string | undefined {
    const index = currentRecurrenceWeekdayTimes?.findIndex((row) => row.weekday === weekday) ?? -1;
    const fieldErrors = errors.recurrenceWeekdayTimes as
      | ({ startTime?: { message?: string } } | undefined)[]
      | undefined;

    return index >= 0 ? fieldErrors?.[index]?.startTime?.message : undefined;
  }

  function getFollowingRootError(): string | undefined {
    const fieldError = errors.recurrenceWeekdayTimes as { message?: string } | undefined;

    return fieldError?.message;
  }

  function handleFollowingWeekdayTimesChange(
    nextValue: AppointmentWeekdayTimeDto[],
    reason?: RecurringWeekdayTimePickerChangeReason
  ) {
    setValue("recurrenceWeekdayTimes", nextValue, {
      shouldDirty: true,
      shouldValidate: reason === "time"
    });

    if (reason === "toggle") {
      clearErrors("recurrenceWeekdayTimes");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-6 p-8 sm:max-w-lg"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">
            {m.appointment_reschedule_dialog_title()}
          </DialogTitle>
          <DialogDescription className="text-sm leading-6 text-popup-text-muted">
            {m.appointment_reschedule_dialog_description()}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
          {availabilityMode === "manual" ? (
            showRecurringScopeTabs ? (
              <Tabs value={currentScope} onValueChange={handleScopeChange} className="gap-3">
                <TabsList className={`${appointmentTabsListClassName} grid-cols-2`}>
                  <TabsTrigger value="single" className={appointmentTabsTriggerClassName}>
                    {m.appointment_scope_single()}
                  </TabsTrigger>
                  <TabsTrigger value="thisAndFollowing" className={appointmentTabsTriggerClassName}>
                    {m.appointment_scope_following()}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="single" className="py-0!">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-popup-text-muted">
                        {m.appointment_dialog_date_label()}
                      </label>
                      <Controller
                        control={control}
                        name="date"
                        render={({ field }) => (
                          <ZonedDatePicker
                            dateKey={field.value}
                            onDateKeyChange={field.onChange}
                            minInstant={today}
                            timeZone={timeZone}
                            placeholder={m.appointment_dialog_date_placeholder()}
                          />
                        )}
                      />
                      {errors.date && (
                        <p className="text-xs text-destructive">{errors.date.message}</p>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-popup-text-muted">
                        {m.appointment_dialog_time_label()}
                      </label>
                      <Controller
                        control={control}
                        name="startTime"
                        render={({ field }) => (
                          <TimeCombobox
                            value={field.value}
                            onChange={field.onChange}
                            placeholder={m.appointment_dialog_time_placeholder()}
                            invalid={!!errors.startTime}
                            stepMinutes={TIME_STEP_MINUTES}
                            disabledOptions={disabledTimeOptions}
                          />
                        )}
                      />
                      {errors.startTime && (
                        <p className="text-xs text-destructive">{errors.startTime.message}</p>
                      )}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="thisAndFollowing" className="space-y-3 py-0!">
                  <Controller
                    control={control}
                    name="recurrenceWeekdayTimes"
                    render={({ field }) => (
                      <RecurringWeekdayTimePicker
                        value={field.value}
                        onChange={handleFollowingWeekdayTimesChange}
                        getDefaultStartTime={getDefaultFollowingStartTime}
                        getStartTimeError={getFollowingStartTimeError}
                        errorMessage={getFollowingRootError()}
                        stepMinutes={TIME_STEP_MINUTES}
                      />
                    )}
                  />
                </TabsContent>
              </Tabs>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-popup-text-muted">
                    {m.appointment_dialog_date_label()}
                  </label>
                  <Controller
                    control={control}
                    name="date"
                    render={({ field }) => (
                      <ZonedDatePicker
                        dateKey={field.value}
                        onDateKeyChange={field.onChange}
                        minInstant={today}
                        timeZone={timeZone}
                        placeholder={m.appointment_dialog_date_placeholder()}
                      />
                    )}
                  />
                  {errors.date && <p className="text-xs text-destructive">{errors.date.message}</p>}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-popup-text-muted">
                    {m.appointment_dialog_time_label()}
                  </label>
                  <Controller
                    control={control}
                    name="startTime"
                    render={({ field }) => (
                      <TimeCombobox
                        value={field.value}
                        onChange={field.onChange}
                        placeholder={m.appointment_dialog_time_placeholder()}
                        invalid={!!errors.startTime}
                        stepMinutes={TIME_STEP_MINUTES}
                        disabledOptions={disabledTimeOptions}
                      />
                    )}
                  />
                  {errors.startTime && (
                    <p className="text-xs text-destructive">{errors.startTime.message}</p>
                  )}
                </div>
              </div>
            )
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-xs font-semibold text-popup-text-muted">
                {m.appointment_reschedule_slots_select()}
              </p>

              <AppointmentSlotPicker
                isLoading={isLoadingAvailability}
                slotsByDate={slotsByDate}
                selectedDate={currentDate}
                selectedStartTime={currentStartTime}
                timeZone={timeZone}
                onSelect={(slot) => {
                  setValue("date", slot.date, {
                    shouldDirty: true,
                    shouldValidate: true
                  });
                  setValue("startTime", slot.startTime, {
                    shouldDirty: true,
                    shouldValidate: true
                  });
                }}
              />

              {selectedSlot && (
                <p className="text-xs text-popup-text-muted">
                  {m.appointment_reschedule_selected_slot({
                    time: `${formatZonedDateWithWeekday(selectedSlot.startsAt, timeZone)} ${formatZonedTimeRange(
                      selectedSlot.startsAt,
                      selectedSlot.endsAt,
                      timeZone
                    )}`
                  })}
                </p>
              )}

              {(errors.date || errors.startTime) && (
                <p className="text-xs text-destructive">
                  {errors.date?.message ?? errors.startTime?.message}
                </p>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-popup-text-muted">
                  {m.appointment_reschedule_comment_label()}
                </label>
                <Controller
                  control={control}
                  name="clientRescheduleComment"
                  render={({ field }) => (
                    <Textarea
                      {...field}
                      variant="dark"
                      maxLength={10_000}
                      className="min-h-24"
                      autoFocus={false}
                      placeholder={m.appointment_reschedule_comment_placeholder()}
                    />
                  )}
                />
                {errors.clientRescheduleComment && (
                  <p className="text-xs text-destructive">
                    {errors.clientRescheduleComment.message}
                  </p>
                )}
              </div>
            </div>
          )}

          {currentScope !== "thisAndFollowing" && (
            <Controller
              control={control}
              name="applyCancellationPolicy"
              render={({ field }) => (
                <CancellationPolicyNotice
                  applyCancellationPolicy={field.value}
                  cancellationPolicyApplied={isCancellationPolicyApplied}
                  cancellationPolicyHours={cancellationPolicyHours}
                  onApplyCancellationPolicyChange={field.onChange}
                  readOnly={availabilityMode === "slots"}
                  shouldOfferCancellationPolicy={shouldOfferCancellationPolicy}
                />
              )}
            />
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline-dark"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              {m.common_cancel()}
            </Button>
            <Button
              type="submit"
              variant="light"
              disabled={isLoading || !isValid || !hasScheduleChanges}
            >
              {isLoading ? m.common_saving() : m.appointment_action_reschedule()}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
