import type { AppointmentMutationScope } from "@verseup/core";
import { useEffect, useState } from "react";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";
import { Button } from "~/shared/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";
import { Tabs, TabsList, TabsTrigger } from "~/shared/ui/components/tabs";
import { appointmentTabsListClassName, appointmentTabsTriggerClassName } from "./appointment-tabs";

interface AppointmentDeleteDialogProps {
  isLoading: boolean;
  isRecurring?: boolean;
  onConfirm: (scope?: AppointmentMutationScope) => void | Promise<void>;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  recurringWeekdays?: number[];
}

export function AppointmentDeleteDialog({
  isLoading,
  isRecurring = false,
  onConfirm,
  onOpenChange,
  open,
  recurringWeekdays = []
}: AppointmentDeleteDialogProps) {
  const [scope, setScope] = useState<AppointmentMutationScope>("single");
  const weekdayList = formatWeekdayList(recurringWeekdays);

  useEffect(() => {
    if (open) {
      setScope("single");
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 p-8 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">
            {m.appointment_delete_confirm_title()}
          </DialogTitle>
          <DialogDescription className="text-sm leading-6 text-popup-text-muted">
            {m.appointment_delete_confirm_description()}
          </DialogDescription>
        </DialogHeader>

        {isRecurring && (
          <div className="space-y-3">
            <Tabs value={scope} onValueChange={(value) => setScope(toMutationScope(value))}>
              <TabsList className={`${appointmentTabsListClassName} grid-cols-2`}>
                <TabsTrigger value="single" className={appointmentTabsTriggerClassName}>
                  {m.appointment_scope_single()}
                </TabsTrigger>
                <TabsTrigger value="thisAndFollowing" className={appointmentTabsTriggerClassName}>
                  {m.appointment_scope_following()}
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {scope === "thisAndFollowing" && (
              <p className="rounded-2xl bg-popup-muted px-4 py-3 text-sm leading-6 text-popup-text-muted">
                {weekdayList
                  ? m.appointment_delete_following_weekdays_notice({ weekdays: weekdayList })
                  : m.appointment_delete_following_notice()}
              </p>
            )}
          </div>
        )}

        <DialogFooter className="pt-2">
          <Button variant="outline-dark" onClick={() => onOpenChange(false)} disabled={isLoading}>
            {m.common_cancel()}
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              void onConfirm(isRecurring ? scope : undefined);
            }}
            disabled={isLoading}
          >
            {isLoading ? m.common_saving() : m.appointment_delete_confirm_action()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function toMutationScope(value: string): AppointmentMutationScope {
  return value === "thisAndFollowing" ? "thisAndFollowing" : "single";
}

function formatWeekdayList(weekdays: number[]): string | null {
  const normalizedWeekdays = [...new Set(weekdays)]
    .filter((weekday) => Number.isInteger(weekday) && weekday >= 0 && weekday <= 6)
    .sort((left, right) => weekdayToMondayOrder(left) - weekdayToMondayOrder(right));

  if (normalizedWeekdays.length === 0) {
    return null;
  }

  const locale = getLocale() === "uk" ? "uk-UA" : "en-US";
  const labels = normalizedWeekdays.map((weekday) => formatWeekday(weekday, locale));

  return new Intl.ListFormat(locale, { style: "short", type: "conjunction" }).format(labels);
}

function formatWeekday(weekday: number, locale: string): string {
  const date = new Date(Date.UTC(2024, 0, weekday === 0 ? 7 : weekday + 7));

  return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(date);
}

function weekdayToMondayOrder(weekday: number): number {
  return weekday === 0 ? 6 : weekday - 1;
}
