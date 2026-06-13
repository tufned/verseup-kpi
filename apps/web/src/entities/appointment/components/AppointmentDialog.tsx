import {
  OfferingBillingMode,
  OfferingType,
  getWeekdayFromDateKey,
  getZonedDateKey,
  type AppointmentDto,
  type AppointmentWeekdayTimeDto,
  type ClientDto,
  type ClientGroupWithMembersDto,
  type ClientOfferingDetailsDto,
  type OfferingDto
} from "@verseup/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { fetchClientById, useClientsStore } from "~/entities/client";
import { useMyOfferings } from "~/entities/offering/lib/use-my-offerings";
import { Button } from "~/shared/ui/components/button";
import { requestSetupChecklistRefresh } from "~/shared/lib/setup-checklist-events";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";
import { Input } from "~/shared/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/shared/ui/components/tabs";
import { TimeCombobox } from "~/shared/ui/components/time-combobox";
import { ZonedDatePicker } from "~/shared/ui/components/zoned-date-picker";
import { m } from "~/paraglide/messages";
import {
  buildAvailabilityRange,
  buildBlockedTimeOptions,
  buildZonedDayRange
} from "../lib/appointment-scheduling";
import { appointmentFormMapper } from "../mappers/appointment-form.mapper";
import {
  createAppointment,
  createRecurringAppointment,
  fetchAppointments
} from "../service/appointment.service";
import { buildSubject, parseSubject, type AppointmentFormValues } from "../types/appointment.types";
import { appointmentFormSchema } from "../validations/appointment-form.schema";
import { appointmentTabsListClassName, appointmentTabsTriggerClassName } from "./appointment-tabs";
import {
  RecurringWeekdayTimePicker,
  sortWeekdayTimes,
  type RecurringWeekdayTimePickerChangeReason
} from "./RecurringWeekdayTimePicker";
import { SubjectCombobox } from "./SubjectCombobox";

interface AppointmentDialogProps {
  open: boolean;
  defaultDate?: string;
  defaultStartTime?: string;
  defaultSubject?: string | null;
  timeZone: string;
  createContext?: {
    offerings: OfferingDto[];
    clients: ClientDto[];
    groups: ClientGroupWithMembersDto[];
  };
  loadCreateContext?: () => Promise<{
    offerings: OfferingDto[];
    clients: ClientDto[];
    groups: ClientGroupWithMembersDto[];
  }>;
  loadClientOfferings?: (clientId: number) => Promise<ClientOfferingDetailsDto[]>;
  loadAppointments?: (from: Date, to: Date) => Promise<AppointmentDto[]>;
  createAppointmentOverride?: typeof createAppointment;
  createRecurringAppointmentOverride?: typeof createRecurringAppointment;
  onOpenChange: (open: boolean) => void;
  onSaved: (appointment: AppointmentDto) => void;
}

const TIME_STEP_MINUTES = 15;

const DEFAULT_VALUES: AppointmentFormValues = {
  subject: null,
  clientOfferingId: null,
  date: "",
  startTime: "",
  topic: "",
  recurrenceEnabled: false,
  recurrenceWeekdayTimes: []
};

export function AppointmentDialog({
  open,
  defaultDate,
  defaultStartTime,
  defaultSubject,
  timeZone: userTimeZone,
  createContext,
  loadCreateContext,
  loadClientOfferings,
  loadAppointments,
  createAppointmentOverride,
  createRecurringAppointmentOverride,
  onOpenChange,
  onSaved
}: AppointmentDialogProps) {
  const storeClients = useClientsStore((s) => s.clients);
  const storeGroups = useClientsStore((s) => s.groups);
  const today = useMemo(() => buildAvailabilityRange(userTimeZone, 0).startsAt, [userTimeZone]);

  const { offerings } = useMyOfferings(open);
  const [loadedCreateContext, setLoadedCreateContext] = useState(createContext ?? null);
  const effectiveOfferings = loadedCreateContext?.offerings ?? offerings;
  const effectiveClients = loadedCreateContext?.clients ?? storeClients;
  const effectiveGroups = loadedCreateContext?.groups ?? storeGroups;
  const offeringsById = useMemo(
    () => new Map(effectiveOfferings.map((o) => [o.id, o])),
    [effectiveOfferings]
  );

  const [clientOfferings, setClientOfferings] = useState<ClientOfferingDetailsDto[]>([]);
  const [appointmentsForSelectedDate, setAppointmentsForSelectedDate] = useState<AppointmentDto[]>(
    []
  );
  const [loadingOfferings, setLoadingOfferings] = useState(false);
  const [saving, setSaving] = useState(false);

  const {
    handleSubmit,
    control,
    watch,
    setValue,
    clearErrors,
    getValues,
    reset,
    register,
    formState: { errors }
  } = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentFormSchema),
    defaultValues: DEFAULT_VALUES
  });

  const subjectValue = watch("subject");
  const clientOfferingId = watch("clientOfferingId");
  const selectedDate = watch("date");
  const recurrenceEnabled = watch("recurrenceEnabled");
  const parsed = useMemo(() => parseSubject(subjectValue), [subjectValue]);

  const availableClients = useMemo<ClientDto[]>(() => {
    if (effectiveOfferings.length === 0) return [];
    return effectiveClients.filter((c) =>
      c.offerings.some((oid) => {
        const offering = offeringsById.get(oid);

        return (
          offering?.type === OfferingType.Individual &&
          offering.billingMode === OfferingBillingMode.Package
        );
      })
    );
  }, [effectiveClients, effectiveOfferings.length, offeringsById]);

  const availableGroups = useMemo<ClientGroupWithMembersDto[]>(
    () =>
      effectiveGroups.filter((group) => {
        if (group.offeringId === null) return false;

        return offeringsById.get(group.offeringId)?.billingMode === OfferingBillingMode.Package;
      }),
    [effectiveGroups, offeringsById]
  );

  const individualClientOfferings = useMemo(
    () =>
      clientOfferings.filter(
        (co) =>
          co.offering.type === OfferingType.Individual &&
          co.offering.billingMode === OfferingBillingMode.Package &&
          co.isActive
      ),
    [clientOfferings]
  );

  const selectedGroup: ClientGroupWithMembersDto | null = useMemo(() => {
    if (parsed?.kind !== "group") return null;
    return availableGroups.find((g) => g.id === parsed.id) ?? null;
  }, [parsed, availableGroups]);

  const selectedGroupOffering: OfferingDto | null = useMemo(() => {
    if (!selectedGroup?.offeringId) return null;
    return offeringsById.get(selectedGroup.offeringId) ?? null;
  }, [selectedGroup, offeringsById]);

  const selectedClientOffering = clientOfferings.find((co) => co.id === clientOfferingId);
  const showOfferingSelect = parsed?.kind === "client" && individualClientOfferings.length > 1;

  const linkedOffering =
    parsed?.kind === "client" ? (selectedClientOffering?.offering ?? null) : selectedGroupOffering;

  const duration = linkedOffering?.duration ?? null;

  const disabledTimeOptions = useMemo(() => {
    if (!selectedDate || duration === null) return [];

    return buildBlockedTimeOptions(
      appointmentsForSelectedDate,
      selectedDate,
      duration,
      TIME_STEP_MINUTES,
      userTimeZone
    );
  }, [appointmentsForSelectedDate, duration, selectedDate, userTimeZone]);

  useEffect(() => {
    if (!open) {
      reset(DEFAULT_VALUES);
      setClientOfferings([]);
      setAppointmentsForSelectedDate([]);
      setLoadingOfferings(false);
      setLoadedCreateContext(createContext ?? null);
      return;
    }

    reset({
      ...DEFAULT_VALUES,
      date: defaultDate ?? "",
      startTime: defaultStartTime ?? "",
      subject: defaultSubject ?? null
    });
    setClientOfferings([]);
    setAppointmentsForSelectedDate([]);
    setLoadingOfferings(false);
  }, [createContext, open, defaultDate, defaultStartTime, defaultSubject, reset, userTimeZone]);

  useEffect(() => {
    if (!open || !loadCreateContext) {
      setLoadedCreateContext(createContext ?? null);
      return;
    }

    let cancelled = false;

    void loadCreateContext()
      .then((context) => {
        if (!cancelled) {
          setLoadedCreateContext(context);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadedCreateContext(createContext ?? null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [createContext, loadCreateContext, open]);

  useEffect(() => {
    if (!open || !selectedDate || duration === null) {
      setAppointmentsForSelectedDate([]);
      return;
    }

    let cancelled = false;
    const { startsAt: from, endsAt: to } = buildZonedDayRange(selectedDate, userTimeZone);

    void (loadAppointments ?? fetchAppointments)(from, to)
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
  }, [duration, loadAppointments, open, selectedDate, userTimeZone]);

  useEffect(() => {
    if (!open) return;
    if (parsed?.kind !== "client") {
      setClientOfferings([]);
      setLoadingOfferings(false);
      return;
    }

    let cancelled = false;
    setLoadingOfferings(true);
    const loadOfferings = loadClientOfferings
      ? loadClientOfferings(parsed.id)
      : fetchClientById(parsed.id).then((detail) => detail.clientOfferings);

    loadOfferings
      .then((items) => {
        if (cancelled) return;
        setClientOfferings(items);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingOfferings(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loadClientOfferings, open, parsed?.id, parsed?.kind]);

  useEffect(() => {
    if (!open) return;
    if (parsed?.kind !== "client") return;
    if (individualClientOfferings.length === 1) {
      setValue("clientOfferingId", individualClientOfferings[0].id);
    } else if (individualClientOfferings.length === 0) {
      setValue("clientOfferingId", null);
    } else if (
      clientOfferingId &&
      !individualClientOfferings.some((co) => co.id === clientOfferingId)
    ) {
      setValue("clientOfferingId", null);
    }
  }, [open, individualClientOfferings, parsed?.kind, clientOfferingId, setValue]);

  async function onSubmit(values: AppointmentFormValues) {
    if (!duration) return;
    setSaving(true);
    try {
      if (values.recurrenceEnabled) {
        const dto = appointmentFormMapper.toSeriesCreateDto(values, duration, userTimeZone);
        const result = await (createRecurringAppointmentOverride ?? createRecurringAppointment)(
          dto
        );
        result.appointments.forEach((appointment) => onSaved(appointment));
      } else {
        const dto = appointmentFormMapper.toCreateDto(values, duration, userTimeZone);
        const saved = await (createAppointmentOverride ?? createAppointment)(dto);
        onSaved(saved);
      }
      requestSetupChecklistRefresh();
      toast.success(m.appointment_saved());
      onOpenChange(false);
    } catch {
      //
    } finally {
      setSaving(false);
    }
  }

  function handleScheduleModeChange(value: string) {
    const enabled = value === "repeat";
    setValue("recurrenceEnabled", enabled, { shouldDirty: true });

    if (!enabled) {
      clearErrors("recurrenceWeekdayTimes");
      return;
    }

    clearErrors(["date", "startTime", "recurrenceWeekdayTimes"]);
    ensureRecurringWeekdayForDate(getValues("date") || getZonedDateKey(new Date(), userTimeZone));
  }

  function ensureRecurringWeekdayForDate(dateKey: string) {
    const weekday = getWeekdayFromDateKey(dateKey);
    const current = getValues("recurrenceWeekdayTimes");

    if (current.some((row) => row.weekday === weekday)) {
      return;
    }

    const fallbackStartTime =
      getValues("startTime") || defaultStartTime || current[0]?.startTime || "";

    setValue(
      "recurrenceWeekdayTimes",
      sortWeekdayTimes([...current, { weekday, startTime: fallbackStartTime }]),
      { shouldDirty: true }
    );
  }

  function handleRecurringWeekdayTimesChange(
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

  function getDefaultRecurringStartTime() {
    const current = getValues("recurrenceWeekdayTimes");

    return getValues("startTime") || defaultStartTime || current[0]?.startTime || "";
  }

  function getRecurringStartTimeError(weekday: number): string | undefined {
    const index = getValues("recurrenceWeekdayTimes").findIndex((row) => row.weekday === weekday);
    const fieldErrors = errors.recurrenceWeekdayTimes as
      | ({ startTime?: { message?: string } } | undefined)[]
      | undefined;

    return index >= 0 ? fieldErrors?.[index]?.startTime?.message : undefined;
  }

  function getRecurringRootError(): string | undefined {
    const fieldError = errors.recurrenceWeekdayTimes as { message?: string } | undefined;

    return fieldError?.message;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 p-8 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">
            {m.appointment_dialog_new_title()}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-popup-foreground">
              {m.appointment_dialog_subject_label()}
            </label>
            <Controller
              control={control}
              name="subject"
              render={({ field }) => (
                <SubjectCombobox
                  clients={availableClients}
                  groups={availableGroups}
                  value={field.value}
                  onChange={(next) => {
                    field.onChange(next);
                    setValue("clientOfferingId", null);
                  }}
                  buildSubject={buildSubject}
                />
              )}
            />
            {errors.subject && <p className="text-xs text-destructive">{errors.subject.message}</p>}
          </div>

          {showOfferingSelect && (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-popup-foreground">
                {m.appointment_dialog_offering_label()}
              </label>
              <Controller
                control={control}
                name="clientOfferingId"
                render={({ field }) => (
                  <Select
                    value={field.value?.toString() ?? ""}
                    onValueChange={(v) => field.onChange(Number(v))}
                    disabled={loadingOfferings}
                  >
                    <SelectTrigger variant="dark">
                      <SelectValue placeholder={m.appointment_dialog_offering_placeholder()} />
                    </SelectTrigger>
                    <SelectContent>
                      {individualClientOfferings.map((co) => (
                        <SelectItem key={co.id} value={co.id.toString()}>
                          {co.offering.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          )}

          {linkedOffering && duration !== null && (
            <div className="flex flex-col gap-2 rounded-[16px] corner-superellipse/1.125 bg-popup-muted/50 px-3 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-popup-text-muted">
                {m.appointment_dialog_offering_info_label()}
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium text-popup-foreground">
                  {linkedOffering.title}
                </span>
                <span className="shrink-0 text-xs text-popup-text-muted">
                  {m.appointment_dialog_duration_hint({
                    duration: duration.toString()
                  })}
                </span>
              </div>
            </div>
          )}

          <Tabs
            value={recurrenceEnabled ? "repeat" : "oneTime"}
            onValueChange={handleScheduleModeChange}
            className="gap-3"
          >
            <TabsList className={`${appointmentTabsListClassName} grid-cols-2`}>
              <TabsTrigger value="oneTime" className={appointmentTabsTriggerClassName}>
                {m.appointment_schedule_one_time()}
              </TabsTrigger>
              <TabsTrigger value="repeat" className={appointmentTabsTriggerClassName}>
                {m.appointment_repeat_weekly()}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="oneTime" className="py-0!">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-popup-foreground">
                    {m.appointment_dialog_date_label()}
                  </label>
                  <Controller
                    control={control}
                    name="date"
                    render={({ field }) => (
                      <ZonedDatePicker
                        dateKey={field.value}
                        onDateKeyChange={field.onChange}
                        placeholder={m.appointment_dialog_date_placeholder()}
                        timeZone={userTimeZone}
                        minInstant={today}
                      />
                    )}
                  />
                  {errors.date && <p className="text-xs text-destructive">{errors.date.message}</p>}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-popup-foreground">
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

            <TabsContent value="repeat" className="space-y-3 py-0!">
              <Controller
                control={control}
                name="recurrenceWeekdayTimes"
                render={({ field }) => (
                  <RecurringWeekdayTimePicker
                    value={field.value}
                    onChange={handleRecurringWeekdayTimesChange}
                    getDefaultStartTime={getDefaultRecurringStartTime}
                    getStartTimeError={getRecurringStartTimeError}
                    errorMessage={getRecurringRootError()}
                    stepMinutes={TIME_STEP_MINUTES}
                  />
                )}
              />
            </TabsContent>
          </Tabs>

          {!recurrenceEnabled && (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-popup-foreground">
                {m.appointment_dialog_topic_label()}
              </label>
              <Input
                variant="dark"
                placeholder={m.appointment_dialog_topic_placeholder()}
                {...register("topic")}
                aria-invalid={!!errors.topic}
              />
              {errors.topic && <p className="text-xs text-destructive">{errors.topic.message}</p>}
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline-dark"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              {m.common_cancel()}
            </Button>
            <Button type="submit" variant="light" disabled={saving || !duration}>
              {saving ? m.common_saving() : m.common_create()}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
