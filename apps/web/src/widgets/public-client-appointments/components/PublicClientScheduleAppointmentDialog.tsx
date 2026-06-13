import { CalendarAdd01Icon } from "@hugeicons/core-free-icons";
import {
  OfferingBillingMode,
  OfferingType,
  type AppointmentAvailabilityBlockDto,
  type AppointmentDto,
  type ClientOfferingDetailsDto,
  type PublicClientDto
} from "@verseup/core";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  buildAvailabilityRange,
  buildAvailabilitySlotOptions,
  createPublicClientAppointment,
  fetchPublicClientOfferingAppointmentAvailability
} from "~/entities/appointment";
import { getPublicClientTimeZones } from "~/entities/client";
import { AppointmentSlotPicker } from "~/entities/appointment/components/AppointmentSlotPicker";
import { m } from "~/paraglide/messages";
import { formatZonedDateWithWeekday, formatZonedTimeRange } from "~/shared/lib/time-zone";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";
import { Icon } from "~/shared/ui/components/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";

interface PublicClientScheduleAppointmentDialogProps {
  client: PublicClientDto;
  onScheduled?: (appointment: AppointmentDto) => void;
}

const SCHEDULE_LOOKAHEAD_DAYS = 14;

function getSchedulableClientOfferings(client: PublicClientDto): ClientOfferingDetailsDto[] {
  return client.clientOfferings.filter((clientOffering) => {
    const offering = clientOffering.offering;

    return (
      clientOffering.isActive &&
      offering.type === OfferingType.Individual &&
      offering.billingMode === OfferingBillingMode.Package &&
      offering.duration !== null
    );
  });
}

export function PublicClientScheduleAppointmentDialog({
  client,
  onScheduled
}: PublicClientScheduleAppointmentDialogProps) {
  const clientOfferings = useMemo(() => getSchedulableClientOfferings(client), [client]);
  const { displayTimeZone } = getPublicClientTimeZones(client);
  const [open, setOpen] = useState(false);
  const [selectedClientOfferingId, setSelectedClientOfferingId] = useState<number | null>(
    clientOfferings[0]?.id ?? null
  );
  const [availabilityBlocks, setAvailabilityBlocks] = useState<AppointmentAvailabilityBlockDto[]>(
    []
  );
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedStartTime, setSelectedStartTime] = useState("");

  useEffect(() => {
    if (!open) {
      return;
    }

    setSelectedClientOfferingId((current) => current ?? clientOfferings[0]?.id ?? null);
    setSelectedDate("");
    setSelectedStartTime("");
  }, [clientOfferings, open]);

  const selectedClientOffering =
    clientOfferings.find((clientOffering) => clientOffering.id === selectedClientOfferingId) ??
    null;
  const durationMinutes = selectedClientOffering?.offering.duration ?? null;

  useEffect(() => {
    if (!open || !selectedClientOffering || durationMinutes === null) {
      setAvailabilityBlocks([]);
      return;
    }

    let cancelled = false;
    const { startsAt: from, endsAt: to } = buildAvailabilityRange(
      displayTimeZone,
      SCHEDULE_LOOKAHEAD_DAYS
    );
    setIsLoadingAvailability(true);

    fetchPublicClientOfferingAppointmentAvailability(
      client.publicToken,
      selectedClientOffering.id,
      from,
      to,
      durationMinutes
    )
      .then((blocks) => {
        if (!cancelled) {
          setAvailabilityBlocks(blocks);
        }
      })
      .catch((error) => {
        logger.error(error);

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
  }, [client.publicToken, displayTimeZone, durationMinutes, open, selectedClientOffering]);

  const slotOptions = useMemo(
    () =>
      durationMinutes === null
        ? []
        : buildAvailabilitySlotOptions(availabilityBlocks, durationMinutes, 30, displayTimeZone),
    [availabilityBlocks, displayTimeZone, durationMinutes]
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
    (slot) => slot.date === selectedDate && slot.startTime === selectedStartTime
  );

  async function handleSchedule() {
    if (!selectedClientOffering || !selectedSlot) {
      return;
    }

    setIsSaving(true);

    try {
      const appointment = await createPublicClientAppointment(
        client.publicToken,
        selectedClientOffering.id,
        {
          startsAt: selectedSlot.startsAt,
          endsAt: selectedSlot.endsAt
        }
      );

      onScheduled?.(appointment);
      toast.success(m.appointment_saved());
      setOpen(false);
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      {clientOfferings.length !== 0 && (
        <Button onClick={() => setOpen(true)} className="px-5! h-11">
          <Icon icon={CalendarAdd01Icon} className="size-5" />
          {m.client_page_schedule_appointment()}
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-6 p-8 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-popup-foreground">
              {m.client_page_schedule_title()}
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-popup-text-muted">
                {m.appointment_dialog_offering_label()}
              </label>
              <Select
                value={selectedClientOfferingId?.toString() ?? ""}
                onValueChange={(value) => {
                  setSelectedClientOfferingId(Number(value));
                  setSelectedDate("");
                  setSelectedStartTime("");
                }}
              >
                <SelectTrigger variant="dark">
                  <SelectValue placeholder={m.appointment_dialog_offering_placeholder()} />
                </SelectTrigger>
                <SelectContent>
                  {clientOfferings.map((clientOffering) => (
                    <SelectItem key={clientOffering.id} value={clientOffering.id.toString()}>
                      {clientOffering.offering.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-3">
              <p className="text-xs font-semibold text-popup-text-muted">
                {m.appointment_reschedule_slots_select()}
              </p>

              <AppointmentSlotPicker
                isLoading={isLoadingAvailability}
                slotsByDate={slotsByDate}
                selectedDate={selectedDate}
                selectedStartTime={selectedStartTime}
                timeZone={displayTimeZone}
                onSelect={(slot) => {
                  setSelectedDate(slot.date);
                  setSelectedStartTime(slot.startTime);
                }}
              />

              {selectedSlot && (
                <p className="text-xs text-popup-text-muted">
                  {m.appointment_reschedule_selected_slot({
                    time: `${formatZonedDateWithWeekday(selectedSlot.startsAt, displayTimeZone)} ${formatZonedTimeRange(
                      selectedSlot.startsAt,
                      selectedSlot.endsAt,
                      displayTimeZone
                    )}`
                  })}
                </p>
              )}
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline-dark"
              onClick={() => setOpen(false)}
              disabled={isSaving}
            >
              {m.common_cancel()}
            </Button>
            <Button
              type="button"
              variant="light"
              disabled={isSaving || !selectedSlot}
              onClick={handleSchedule}
            >
              {isSaving ? m.common_saving() : m.client_page_schedule_appointment()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
