import {
  AppointmentType,
  type AppointmentCancelDto,
  type AppointmentDto,
  type AppointmentRescheduleDto,
  type PublicClientDto
} from "@verseup/core";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AppointmentCard,
  cancelPublicClientAppointment,
  fetchPublicClientAppointmentAvailability,
  fetchPublicClientAppointments,
  reschedulePublicClientAppointment
} from "~/entities/appointment";
import { getPublicClientTimeZones } from "~/entities/client";
import { m } from "~/paraglide/messages";
import { formatZonedDate } from "~/shared/lib/time-zone";
import logger from "~/shared/lib/utils/logger";
import { cn } from "~/shared/lib/utils/cn";
import { Loader } from "~/shared/ui/components/loader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/shared/ui/components/tabs";
import { PublicClientScheduleAppointmentDialog } from "./PublicClientScheduleAppointmentDialog";

interface PublicClientAppointmentsSectionProps {
  className?: string;
  client: PublicClientDto;
}

type Tab = "past" | "upcoming";

function splitAppointments(appointments: AppointmentDto[], now: Date) {
  const past: AppointmentDto[] = [];
  const upcoming: AppointmentDto[] = [];

  for (const appointment of appointments) {
    if (new Date(appointment.endsAt).getTime() < now.getTime()) {
      past.push(appointment);
    } else {
      upcoming.push(appointment);
    }
  }

  past.sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
  upcoming.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  return { past, upcoming };
}

export function PublicClientAppointmentsSection({
  client,
  className
}: PublicClientAppointmentsSectionProps) {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<AppointmentDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("upcoming");
  const [now, setNow] = useState(() => new Date());
  const [scheduledAppointment, setScheduledAppointment] = useState<AppointmentDto | null>(null);
  const { displayTimeZone } = getPublicClientTimeZones(client);

  useEffect(() => {
    let isCancelled = false;

    async function loadAppointments() {
      setIsLoading(true);

      try {
        const response = await fetchPublicClientAppointments(client.publicToken);

        if (!isCancelled) {
          setAppointments(response);
          setNow(new Date());
        }
      } catch (error) {
        logger.error(error);

        if (!isCancelled) {
          setAppointments([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadAppointments();

    return () => {
      isCancelled = true;
    };
  }, [client.publicToken]);

  const refreshAppointments = useCallback(async () => {
    try {
      const response = await fetchPublicClientAppointments(client.publicToken);
      setAppointments(response);
      setNow(new Date());
    } catch (error) {
      logger.error(error);
    }
  }, [client.publicToken]);

  const { past, upcoming } = useMemo(
    () => splitAppointments(appointments, now),
    [appointments, now]
  );

  const replaceAppointment = useCallback((updated: AppointmentDto) => {
    setAppointments((current) =>
      current.map((appointment) => (appointment.id === updated.id ? updated : appointment))
    );
  }, []);
  const upsertAppointment = useCallback((updated: AppointmentDto) => {
    setAppointments((current) => {
      if (current.some((appointment) => appointment.id === updated.id)) {
        return current.map((appointment) =>
          appointment.id === updated.id ? updated : appointment
        );
      }

      return [...current, updated];
    });
  }, []);

  useEffect(() => {
    if (!scheduledAppointment) {
      return;
    }

    upsertAppointment(scheduledAppointment);
    setNow(new Date());
    setActiveTab("upcoming");
  }, [scheduledAppointment, upsertAppointment]);

  const handleCancel = useCallback(
    async (id: number, payload?: AppointmentCancelDto) => {
      const updated = await cancelPublicClientAppointment(client.publicToken, id, payload);
      replaceAppointment(updated);
      toast.success(m.appointment_cancelled());
    },
    [client.publicToken, replaceAppointment]
  );

  const handleReschedule = useCallback(
    async (id: number, payload: AppointmentRescheduleDto) => {
      const result = await reschedulePublicClientAppointment(client.publicToken, id, payload);

      upsertAppointment(result.appointment);

      if (result.replacementAppointment) {
        upsertAppointment(result.replacementAppointment);
      }

      toast.success(m.appointment_rescheduled());
    },
    [client.publicToken, upsertAppointment]
  );

  const handleOpenAppointment = useCallback(
    (id: number) => {
      void navigate({
        to: ".",
        search: (previous: Record<string, unknown> | undefined) => ({
          ...(previous ?? {}),
          appointment: id
        })
      });
    },
    [navigate]
  );

  function renderAppointmentScroller(items: AppointmentDto[], emptyText: string) {
    if (items.length === 0) {
      return (
        <p className="min-h-30 flex items-center justify-center text-sm text-text-secondary">
          {emptyText}
        </p>
      );
    }

    return (
      <div className="-mx-6 overflow-x-auto px-6 pb-2 sm:mx-0 sm:px-0">
        <div className="flex w-max gap-3">
          {items.map((appointment) => {
            const canCancelFromClientPage = appointment.type !== AppointmentType.Group;
            const canRescheduleFromClientPage = appointment.type !== AppointmentType.Group;

            return (
              <article
                key={appointment.id}
                className="flex w-[min(82vw,320px)] shrink-0 flex-col gap-2 sm:w-80"
              >
                <p className="text-xs font-medium tracking-wide text-text-secondary uppercase">
                  {formatZonedDate(appointment.startsAt, displayTimeZone)}
                </p>
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  cancellationPolicyHours={client.tutor.cancellationPolicyHours}
                  cancellationPolicyMode="auto"
                  displayMode="publicClient"
                  showPaymentStatus={false}
                  timeZone={displayTimeZone}
                  onCancel={canCancelFromClientPage ? handleCancel : undefined}
                  onClick={handleOpenAppointment}
                  onReschedule={canRescheduleFromClientPage ? handleReschedule : undefined}
                  onBeforeRescheduleOpen={
                    canRescheduleFromClientPage ? refreshAppointments : undefined
                  }
                  rescheduleMode="slots"
                  loadRescheduleAvailability={(range) =>
                    fetchPublicClientAppointmentAvailability(
                      client.publicToken,
                      appointment.id,
                      range.from,
                      range.to
                    )
                  }
                />
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <section className={cn("flex flex-col", className)}>
      <h2 className="text-base font-medium text-primary">{m.entity_appointments_title()}</h2>

      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as Tab)}
        className="mt-3 gap-0"
      >
        <div className="flex justify-between flex-wrap gap-4">
          <TabsList>
            <TabsTrigger value="past">{m.appointment_tab_past()}</TabsTrigger>
            <TabsTrigger value="upcoming">{m.appointment_tab_upcoming()}</TabsTrigger>
          </TabsList>
          <div className="">
            <PublicClientScheduleAppointmentDialog
              client={client}
              onScheduled={setScheduledAppointment}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader size="lg" />
          </div>
        ) : (
          <>
            <TabsContent value="past" className="mt-4">
              {renderAppointmentScroller(past, m.entity_appointments_past_empty())}
            </TabsContent>
            <TabsContent value="upcoming" className="mt-4">
              {renderAppointmentScroller(upcoming, m.entity_appointments_upcoming_empty())}
            </TabsContent>
          </>
        )}
      </Tabs>
    </section>
  );
}
