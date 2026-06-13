import { createFileRoute } from "@tanstack/react-router";
import { Currency, LANGUAGE, type WorkingHourDto } from "@verseup/core";
import { useEffect, useState, type FormEvent } from "react";
import { WorkingHoursEditor } from "~/entities/user";
import { updateMyProfile } from "~/entities/user/service/user.service";
import { normalizeOptionalString } from "~/entities/user/utils/user.utils";
import { PaymentInstructionsEditor } from "~/features/payment";
import { useTutorTimeZone } from "~/features/session";
import { useSessionStore } from "~/features/session/model";
import { m } from "~/paraglide/messages";
import { applyEntityLocale } from "~/shared/lib/i18n/entity-locale";
import { resolveTimeZone } from "~/shared/lib/time-zone";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import { Input } from "~/shared/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { TimeZoneSelect } from "~/shared/ui/components/time-zone-select";

export const Route = createFileRoute("/_protected/settings/general")({
  component: GeneralSettingsPage
});

const CURRENCY_SYMBOLS: Record<Currency, string> = {
  [Currency.UAH]: "₴",
  [Currency.USD]: "$",
  [Currency.EUR]: "€",
  [Currency.GBP]: "£",
  [Currency.PLN]: "zł",
  [Currency.CAD]: "C$"
};

function GeneralSettingsPage() {
  const user = useSessionStore((state) => state.user);
  const tutorTimeZone = useTutorTimeZone();
  const updateUser = useSessionStore((state) => state.updateUser);
  const [cancellationPolicyHours, setCancellationPolicyHours] = useState("");
  const [savedCancellationPolicyHours, setSavedCancellationPolicyHours] = useState("");
  const [isSavingCancellationPolicy, setIsSavingCancellationPolicy] = useState(false);
  const [paymentInstructions, setPaymentInstructions] = useState("");
  const [savedPaymentInstructions, setSavedPaymentInstructions] = useState("");
  const [isSavingPaymentInstructions, setIsSavingPaymentInstructions] = useState(false);
  const [workingHours, setWorkingHours] = useState<WorkingHourDto[]>([]);
  const [savedWorkingHours, setSavedWorkingHours] = useState<WorkingHourDto[]>([]);
  const [isSavingWorkingHours, setIsSavingWorkingHours] = useState(false);
  const [clientRescheduleNoticeHours, setClientRescheduleNoticeHours] = useState("");
  const [savedClientRescheduleNoticeHours, setSavedClientRescheduleNoticeHours] = useState("");
  const [appointmentGapMinutes, setAppointmentGapMinutes] = useState("0");
  const [savedAppointmentGapMinutes, setSavedAppointmentGapMinutes] = useState("0");
  const [language, setLanguage] = useState<LANGUAGE>(LANGUAGE.UK);
  const [isSavingLanguage, setIsSavingLanguage] = useState(false);
  const [currency, setCurrency] = useState<Currency>(Currency.UAH);
  const [isSavingCurrency, setIsSavingCurrency] = useState(false);
  const [timeZone, setTimeZone] = useState(tutorTimeZone);
  const [isSavingTimeZone, setIsSavingTimeZone] = useState(false);

  useEffect(() => {
    const currentCancellationPolicyHours =
      user?.cancellationPolicyHours === null || user?.cancellationPolicyHours === undefined
        ? ""
        : String(user.cancellationPolicyHours);
    const currentPaymentInstructions = user?.paymentInstructions ?? "";

    setCancellationPolicyHours(currentCancellationPolicyHours);
    setSavedCancellationPolicyHours(currentCancellationPolicyHours);
    setPaymentInstructions(currentPaymentInstructions);
    setSavedPaymentInstructions(currentPaymentInstructions);
    setWorkingHours(user?.workingHours ?? []);
    setSavedWorkingHours(user?.workingHours ?? []);
    setLanguage(user?.language ?? LANGUAGE.UK);
    setCurrency((user?.currency as Currency | undefined) ?? Currency.UAH);
    setTimeZone(tutorTimeZone);
    const currentClientRescheduleNoticeHours =
      user?.clientRescheduleNoticeHours === null || user?.clientRescheduleNoticeHours === undefined
        ? ""
        : String(user.clientRescheduleNoticeHours);
    const currentAppointmentGapMinutes =
      user?.appointmentGapMinutes === undefined ? "0" : String(user.appointmentGapMinutes);

    setClientRescheduleNoticeHours(currentClientRescheduleNoticeHours);
    setSavedClientRescheduleNoticeHours(currentClientRescheduleNoticeHours);
    setAppointmentGapMinutes(currentAppointmentGapMinutes);
    setSavedAppointmentGapMinutes(currentAppointmentGapMinutes);
  }, [
    user?.appointmentGapMinutes,
    user?.cancellationPolicyHours,
    user?.clientRescheduleNoticeHours,
    user?.language,
    user?.currency,
    user?.paymentInstructions,
    tutorTimeZone,
    user?.workingHours
  ]);

  const hasCancellationPolicyChanges =
    cancellationPolicyHours.trim() !== savedCancellationPolicyHours.trim();
  const hasPaymentInstructionsChanges =
    paymentInstructions.trim() !== savedPaymentInstructions.trim();
  const hasWorkingHoursChanges =
    JSON.stringify(workingHours) !== JSON.stringify(savedWorkingHours) ||
    clientRescheduleNoticeHours.trim() !== savedClientRescheduleNoticeHours.trim() ||
    appointmentGapMinutes.trim() !== savedAppointmentGapMinutes.trim();

  function parseCancellationPolicyHours(value: string): number | null {
    const trimmedValue = value.trim();

    if (!trimmedValue) {
      return null;
    }

    const parsedValue = Number(trimmedValue);

    if (!Number.isInteger(parsedValue) || parsedValue < 0) {
      throw new Error("Cancellation policy must be a non-negative whole number");
    }

    return parsedValue;
  }

  function parseOptionalNonNegativeInteger(value: string, fieldName: string): number | null {
    const trimmedValue = value.trim();

    if (!trimmedValue) {
      return null;
    }

    const parsedValue = Number(trimmedValue);

    if (!Number.isInteger(parsedValue) || parsedValue < 0) {
      throw new Error(`${fieldName} must be a non-negative whole number`);
    }

    return parsedValue;
  }

  function parseNonNegativeInteger(value: string, fieldName: string): number {
    const parsedValue = parseOptionalNonNegativeInteger(value, fieldName);

    return parsedValue ?? 0;
  }

  async function handleCancellationPolicySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hasCancellationPolicyChanges || isSavingCancellationPolicy) {
      return;
    }

    setIsSavingCancellationPolicy(true);

    try {
      const updatedUser = await updateMyProfile({
        cancellationPolicyHours: parseCancellationPolicyHours(cancellationPolicyHours)
      });
      const updatedCancellationPolicyHours =
        updatedUser.cancellationPolicyHours === null
          ? ""
          : String(updatedUser.cancellationPolicyHours);

      setCancellationPolicyHours(updatedCancellationPolicyHours);
      setSavedCancellationPolicyHours(updatedCancellationPolicyHours);
      updateUser({ cancellationPolicyHours: updatedUser.cancellationPolicyHours });
      logger.success(m.settings_cancellation_policy_saved());
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSavingCancellationPolicy(false);
    }
  }

  async function handlePaymentInstructionsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hasPaymentInstructionsChanges || isSavingPaymentInstructions) {
      return;
    }

    setIsSavingPaymentInstructions(true);

    try {
      const updatedUser = await updateMyProfile({
        paymentInstructions: normalizeOptionalString(paymentInstructions)
      });
      const updatedPaymentInstructions = updatedUser.paymentInstructions ?? "";

      setPaymentInstructions(updatedPaymentInstructions);
      setSavedPaymentInstructions(updatedPaymentInstructions);
      updateUser({ paymentInstructions: updatedUser.paymentInstructions });
      logger.success(m.settings_payment_instructions_saved());
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSavingPaymentInstructions(false);
    }
  }

  async function handleWorkingHoursSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hasWorkingHoursChanges || isSavingWorkingHours) {
      return;
    }

    setIsSavingWorkingHours(true);

    try {
      const updatedUser = await updateMyProfile({
        workingHours,
        clientRescheduleNoticeHours: parseOptionalNonNegativeInteger(
          clientRescheduleNoticeHours,
          "Minimum reschedule notice"
        ),
        appointmentGapMinutes: parseNonNegativeInteger(appointmentGapMinutes, "Appointment break")
      });
      const updatedClientRescheduleNoticeHours =
        updatedUser.clientRescheduleNoticeHours === null
          ? ""
          : String(updatedUser.clientRescheduleNoticeHours);
      const updatedAppointmentGapMinutes = String(updatedUser.appointmentGapMinutes);

      setWorkingHours(updatedUser.workingHours);
      setSavedWorkingHours(updatedUser.workingHours);
      setClientRescheduleNoticeHours(updatedClientRescheduleNoticeHours);
      setSavedClientRescheduleNoticeHours(updatedClientRescheduleNoticeHours);
      setAppointmentGapMinutes(updatedAppointmentGapMinutes);
      setSavedAppointmentGapMinutes(updatedAppointmentGapMinutes);
      updateUser({
        workingHours: updatedUser.workingHours,
        clientRescheduleNoticeHours: updatedUser.clientRescheduleNoticeHours,
        appointmentGapMinutes: updatedUser.appointmentGapMinutes
      });
      logger.success(m.settings_working_hours_saved());
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSavingWorkingHours(false);
    }
  }

  async function handleLanguageChange(nextLanguage: LANGUAGE) {
    if (nextLanguage === language || isSavingLanguage) {
      return;
    }

    const previousLanguage = language;
    setLanguage(nextLanguage);
    setIsSavingLanguage(true);

    try {
      const updatedUser = await updateMyProfile({ language: nextLanguage });

      setLanguage(updatedUser.language);
      updateUser({ language: updatedUser.language });
      applyEntityLocale(updatedUser.language);
      logger.success(m.client_page_settings_saved());
    } catch (error) {
      setLanguage(previousLanguage);
      logger.error(error);
    } finally {
      setIsSavingLanguage(false);
    }
  }

  async function handleCurrencyChange(nextCurrency: Currency) {
    if (nextCurrency === currency || isSavingCurrency) {
      return;
    }

    const previousCurrency = currency;
    setCurrency(nextCurrency);
    setIsSavingCurrency(true);

    try {
      const updatedUser = await updateMyProfile({ currency: nextCurrency });

      setCurrency(updatedUser.currency);
      updateUser({ currency: updatedUser.currency });
      logger.success(m.client_page_settings_saved());
    } catch (error) {
      setCurrency(previousCurrency);
      logger.error(error);
    } finally {
      setIsSavingCurrency(false);
    }
  }

  async function handleTimeZoneChange(nextTimeZone: string) {
    if (nextTimeZone === timeZone || isSavingTimeZone) {
      return;
    }

    const previousTimeZone = timeZone;
    setTimeZone(nextTimeZone);
    setIsSavingTimeZone(true);

    try {
      const updatedUser = await updateMyProfile({ timeZone: nextTimeZone });

      const updatedTimeZone = resolveTimeZone(updatedUser.timeZone);
      setTimeZone(updatedTimeZone);
      updateUser({ timeZone: updatedTimeZone });
      logger.success(m.settings_time_zone_saved());
    } catch (error) {
      setTimeZone(previousTimeZone);
      logger.error(error);
    } finally {
      setIsSavingTimeZone(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[24px] font-semibold text-foreground">{m.page_general_title()}</h1>

      <div className="mt-10 max-w-2xl space-y-8">
        <div className="flex items-center justify-between gap-6 py-4 border-b border-input/60">
          <div>
            <p className="text-sm font-medium text-primary">{m.footer_language_label()}</p>
          </div>
          <Select
            value={language}
            onValueChange={(nextLanguage) => {
              void handleLanguageChange(nextLanguage as LANGUAGE);
            }}
            disabled={isSavingLanguage}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={LANGUAGE.EN}>{m.client_page_settings_language_en()}</SelectItem>
              <SelectItem value={LANGUAGE.UK}>{m.client_page_settings_language_uk()}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-6 py-4 border-b border-input/60">
          <div>
            <p className="text-sm font-medium text-primary">{m.settings_currency_label()}</p>
            <p className="mt-1 text-sm text-text-secondary">{m.settings_currency_hint()}</p>
          </div>
          <Select
            value={currency}
            onValueChange={(nextCurrency) => {
              void handleCurrencyChange(nextCurrency as Currency);
            }}
            disabled={isSavingCurrency}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.values(Currency).map((option) => (
                <SelectItem key={option} value={option}>
                  {option} ({CURRENCY_SYMBOLS[option]})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-6 py-4 border-b border-input/60">
          <div>
            <p className="text-sm font-medium text-primary">{m.settings_time_zone_title()}</p>
            <p className="mt-1 text-sm text-text-secondary">{m.settings_time_zone_description()}</p>
          </div>
          <TimeZoneSelect
            value={timeZone}
            onValueChange={(nextTimeZone) => {
              void handleTimeZoneChange(nextTimeZone);
            }}
            disabled={isSavingTimeZone}
            className="w-72"
            searchPlaceholder={m.settings_time_zone_search()}
            emptyMessage={m.appointment_dialog_subject_empty()}
          />
        </div>

        <form
          className="space-y-4 border-b border-input/60 pb-6"
          onSubmit={(event) => {
            void handleWorkingHoursSubmit(event);
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-lg">
              <p className="text-sm font-semibold text-foreground">
                {m.settings_working_hours_title()}
              </p>
              <p className="mt-1 text-sm leading-6 text-text-secondary">
                {m.settings_working_hours_description()}
              </p>
            </div>

            <Button
              type="submit"
              size="sm"
              disabled={!hasWorkingHoursChanges || isSavingWorkingHours}
            >
              {isSavingWorkingHours ? m.common_saving() : m.common_save()}
            </Button>
          </div>

          <WorkingHoursEditor value={workingHours} onChange={setWorkingHours} />

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              id="client-reschedule-notice-hours"
              label={m.settings_client_reschedule_notice_title()}
              labelClassName="text-sm"
              type="number"
              min="0"
              step="1"
              placeholder={m.settings_client_reschedule_notice_placeholder()}
              value={clientRescheduleNoticeHours}
              onChange={(event) => setClientRescheduleNoticeHours(event.target.value)}
              suffix={m.settings_hours_suffix()}
            />

            <Input
              id="appointment-gap-minutes"
              label={m.settings_appointment_gap_title()}
              labelClassName="text-sm"
              type="number"
              min="0"
              step="5"
              max="1440"
              placeholder={m.settings_appointment_gap_placeholder()}
              value={appointmentGapMinutes}
              onChange={(event) => setAppointmentGapMinutes(event.target.value)}
              suffix={m.settings_minutes_suffix()}
            />
          </div>
        </form>

        <form
          className="rounded-[32px] border border-input bg-background px-5 py-5"
          onSubmit={(event) => {
            void handleCancellationPolicySubmit(event);
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-xl">
              <label
                htmlFor="cancellation-policy-hours"
                className="text-sm font-semibold text-foreground"
              >
                {m.settings_cancellation_policy_title()}
              </label>
              <p className="mt-2 text-sm leading-6 text-text-secondary">
                {m.settings_cancellation_policy_description()}
              </p>
            </div>

            <Button
              type="submit"
              disabled={!hasCancellationPolicyChanges || isSavingCancellationPolicy}
            >
              {isSavingCancellationPolicy ? m.common_saving() : m.common_save()}
            </Button>
          </div>

          <Input
            id="cancellation-policy-hours"
            className="mt-5 max-w-56"
            type="number"
            min="0"
            step="1"
            placeholder={m.settings_cancellation_policy_placeholder()}
            value={cancellationPolicyHours}
            onChange={(event) => setCancellationPolicyHours(event.target.value)}
            suffix={m.settings_hours_suffix()}
          />
        </form>

        <form
          className="rounded-[32px] border border-input bg-background px-5 py-5"
          onSubmit={(event) => {
            void handlePaymentInstructionsSubmit(event);
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-foreground">
                {m.settings_payment_instructions_title()}
              </p>
              <p className="mt-2 text-sm leading-6 text-text-secondary">
                {m.settings_payment_instructions_description()}
              </p>
            </div>

            <Button
              type="submit"
              disabled={!hasPaymentInstructionsChanges || isSavingPaymentInstructions}
            >
              {isSavingPaymentInstructions ? m.common_saving() : m.common_save()}
            </Button>
          </div>

          <div className="mt-5">
            <PaymentInstructionsEditor
              idPrefix="payment-instructions"
              value={paymentInstructions}
              onChange={setPaymentInstructions}
            />
          </div>
        </form>
      </div>
    </div>
  );
}
