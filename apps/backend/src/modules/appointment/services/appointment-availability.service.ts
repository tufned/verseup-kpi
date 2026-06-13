import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import {
  AppointmentType,
  addDaysToDateKey,
  datePartsToKey,
  getTimeZoneParts,
  getWeekdayFromDateKey,
  zonedDateTimeToUtc,
  type AppointmentAvailabilityBlockDto,
  type WorkingHourOverrideDto,
  type WorkingHourWindowDto,
  type WorkingHourDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import { PrismaService } from "../../../prisma/prisma.service";
import { APPOINTMENT_ERRORS } from "../constants/appointment-errors.constants";
import type { AppointmentAvailabilityQuery } from "../dto/appointment-availability.query";
import {
  AppointmentRepository,
  type AppointmentBusyInterval,
  type UserSchedulingSettings
} from "../repositories/appointment.repository";
import { AppointmentAutoCompleteService } from "./appointment-auto-complete.service";

const MS_PER_MINUTE = 60_000;
const PUBLIC_AVAILABILITY_STEP_MINUTES = 30;

type Interval = {
  startsAt: Date;
  endsAt: Date;
};

type ListAvailabilityOptions = {
  excludeAppointmentId?: number;
  enforceClientNotice?: boolean;
};

@Injectable()
export class AppointmentAvailabilityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: AppointmentRepository,
    private readonly autoCompleteService: AppointmentAutoCompleteService
  ) {}

  async list(
    userId: number,
    query: AppointmentAvailabilityQuery
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    return this.prisma.$transaction((tx) => this.listForOwner(tx, { userId }, query));
  }

  async listForStaff(
    userId: number,
    staffId: number,
    query: AppointmentAvailabilityQuery,
    excludeAppointmentId?: number
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    return this.prisma.$transaction((tx) =>
      this.listForOwner(tx, { userId, staffId }, query, { excludeAppointmentId })
    );
  }

  async listForPublicClient(
    token: string,
    appointmentId: number,
    query: AppointmentAvailabilityQuery
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    return this.prisma.$transaction(async (tx) => {
      const { userId, staffId, durationMinutes } =
        await this.requirePublicIndividualAppointmentContext(tx, token, appointmentId);

      return this.listForOwner(
        tx,
        { userId, staffId },
        {
          ...query,
          minDurationMinutes: durationMinutes
        },
        {
          excludeAppointmentId: appointmentId,
          enforceClientNotice: true
        }
      );
    });
  }

  async listForPublicClientOffering(
    token: string,
    clientOfferingId: number,
    query: AppointmentAvailabilityQuery
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    return this.prisma.$transaction(async (tx) => {
      const context = await this.requirePublicIndividualClientOfferingContext(
        tx,
        token,
        clientOfferingId
      );

      return this.listForOwner(
        tx,
        { userId: context.userId, staffId: context.staffId },
        {
          ...query,
          minDurationMinutes: context.durationMinutes
        },
        {
          enforceClientNotice: true
        }
      );
    });
  }

  async assertRangeAvailable(
    tx: Prisma.TransactionClient,
    userId: number,
    range: Interval,
    excludeAppointmentId?: number,
    options?: { enforceClientNotice?: boolean; staffId?: number | null }
  ): Promise<void> {
    const durationMinutes = Math.ceil(
      (range.endsAt.getTime() - range.startsAt.getTime()) / MS_PER_MINUTE
    );
    const blocks = await this.listForOwner(
      tx,
      { userId, staffId: options?.staffId ?? null },
      {
        from: range.startsAt,
        to: range.endsAt,
        minDurationMinutes: durationMinutes
      },
      {
        excludeAppointmentId,
        enforceClientNotice: options?.enforceClientNotice
      }
    );
    const containingBlock = blocks.find(
      (block) =>
        block.startsAt.getTime() <= range.startsAt.getTime() &&
        block.endsAt.getTime() >= range.endsAt.getTime()
    );

    if (!containingBlock) {
      throw new ConflictException(APPOINTMENT_ERRORS.UnavailableSlot);
    }
  }

  async requirePublicIndividualAppointmentContext(
    tx: Prisma.TransactionClient,
    token: string,
    appointmentId: number
  ): Promise<{
    clientId: number;
    userId: number;
    staffId: number | null;
    durationMinutes: number;
  }> {
    const client = await this.repo.requirePublicClient(token, tx);

    await this.autoCompleteService.run(tx, client.userId, [appointmentId]);
    const appointment = await this.repo.requireOwned(client.userId, appointmentId, tx);

    if (
      !appointment.participants.some(
        (participant) => participant.clientOffering.clientId === client.id
      )
    ) {
      throw new NotFoundException(APPOINTMENT_ERRORS.NotFound);
    }

    if (appointment.type === AppointmentType.Group) {
      throw new ConflictException(APPOINTMENT_ERRORS.PublicGroupRescheduleForbidden);
    }

    return {
      clientId: client.id,
      userId: client.userId,
      staffId: appointment.staffId,
      durationMinutes: resolvePublicRescheduleDurationMinutes(appointment)
    };
  }

  async requirePublicIndividualClientOfferingContext(
    tx: Prisma.TransactionClient,
    token: string,
    clientOfferingId: number
  ): Promise<{
    clientId: number;
    clientOfferingId: number;
    durationMinutes: number;
    offeringId: number;
    staffId: number | null;
    userId: number;
  }> {
    return this.repo.requirePublicActiveIndividualClientOffering(token, clientOfferingId, tx);
  }

  private async listForOwner(
    tx: Prisma.TransactionClient,
    owner: { userId: number; staffId?: number | null },
    query: AppointmentAvailabilityQuery,
    options: ListAvailabilityOptions = {}
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    const { settings, staffId } = await this.repo.getSchedulingSettings(
      owner.userId,
      owner.staffId ?? null,
      tx
    );
    const timeZone = settings.timeZone;
    const from = resolveAvailabilityStart(query.from, settings, options, timeZone);

    if (from.getTime() >= query.to.getTime()) {
      return [];
    }

    const busyLookupPadding = settings.appointmentGapMinutes * MS_PER_MINUTE;
    const busyIntervals = await this.repo.findActiveBusyIntervals(
      owner.userId,
      {
        startsAt: new Date(from.getTime() - busyLookupPadding),
        endsAt: new Date(query.to.getTime() + busyLookupPadding),
        excludeAppointmentId: options.excludeAppointmentId,
        staffId
      },
      tx
    );
    const blockedIntervals = expandBusyIntervals(busyIntervals, settings.appointmentGapMinutes);
    const available = mergeIntervals(
      buildWorkingIntervals(
        from,
        query.to,
        settings.workingHours,
        settings.workingHourOverrides,
        timeZone
      )
    )
      .flatMap((interval) => subtractBusyIntervals(interval, blockedIntervals))
      .filter((interval) => {
        if (!query.minDurationMinutes) {
          return true;
        }

        return (
          interval.endsAt.getTime() - interval.startsAt.getTime() >=
          query.minDurationMinutes * MS_PER_MINUTE
        );
      });

    return available.sort((left, right) => left.startsAt.getTime() - right.startsAt.getTime());
  }
}

function resolveAvailabilityStart(
  from: Date,
  settings: Pick<UserSchedulingSettings, "clientRescheduleNoticeHours">,
  options: ListAvailabilityOptions,
  timeZone: string
): Date {
  if (!options.enforceClientNotice || settings.clientRescheduleNoticeHours === null) {
    return from;
  }

  const earliestClientStart = ceilDateToStep(
    new Date(Date.now() + settings.clientRescheduleNoticeHours * 60 * MS_PER_MINUTE),
    PUBLIC_AVAILABILITY_STEP_MINUTES,
    timeZone
  );

  return from.getTime() >= earliestClientStart.getTime() ? from : earliestClientStart;
}

function ceilDateToStep(value: Date, stepMinutes: number, timeZone: string): Date {
  const parts = getTimeZoneParts(value, timeZone);
  const dateKey = datePartsToKey(parts);
  const totalMinutes = parts.hour * 60 + parts.minute;
  const roundedMinutes = Math.ceil(totalMinutes / stepMinutes) * stepMinutes;
  const dayOffset = Math.floor(roundedMinutes / (24 * 60));
  const minutesInDay = roundedMinutes % (24 * 60);

  return zonedTimeToUtc(
    addDaysToDateKey(dateKey, dayOffset),
    minutesToTimeString(minutesInDay),
    timeZone
  );
}

function expandBusyIntervals(
  busyIntervals: AppointmentBusyInterval[],
  gapMinutes: number
): AppointmentBusyInterval[] {
  if (gapMinutes === 0) {
    return busyIntervals;
  }

  const gapMs = gapMinutes * MS_PER_MINUTE;

  return busyIntervals.map((interval) => ({
    ...interval,
    startsAt: new Date(interval.startsAt.getTime() - gapMs),
    endsAt: new Date(interval.endsAt.getTime() + gapMs)
  }));
}

function buildWorkingIntervals(
  from: Date,
  to: Date,
  workingHours: WorkingHourDto[],
  workingHourOverrides: WorkingHourOverrideDto[],
  timeZone: string
): Interval[] {
  const intervals: Interval[] = [];
  let dateKey = datePartsToKey(getTimeZoneParts(from, timeZone));
  const overridesByDate = new Map(
    workingHourOverrides.map((override) => [override.date, override])
  );

  while (zonedTimeToUtc(dateKey, "00:00", timeZone).getTime() < to.getTime()) {
    const override = overridesByDate.get(dateKey);
    const dayWorkingHours: WorkingHourWindowDto[] =
      override?.windows ??
      workingHours.filter((item) => item.weekday === getWeekdayFromDateKey(dateKey));

    for (const workingHour of dayWorkingHours) {
      const startsAt = zonedTimeToUtc(dateKey, workingHour.startTime, timeZone);
      const endsAt = zonedTimeToUtc(dateKey, workingHour.endTime, timeZone);
      const clamped = clampInterval({ startsAt, endsAt }, { startsAt: from, endsAt: to });

      if (clamped) {
        intervals.push(clamped);
      }
    }

    dateKey = addDaysToDateKey(dateKey, 1);
  }

  return intervals.sort((left, right) => left.startsAt.getTime() - right.startsAt.getTime());
}

function minutesToTimeString(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function zonedTimeToUtc(dateKey: string, time: string, timeZone: string): Date {
  return zonedDateTimeToUtc(dateKey, time, timeZone);
}

function subtractBusyIntervals(
  interval: Interval,
  busyIntervals: AppointmentBusyInterval[]
): Interval[] {
  return busyIntervals.reduce<Interval[]>(
    (segments, busy) => {
      return segments.flatMap((segment) => subtractBusyInterval(segment, busy));
    },
    [interval]
  );
}

function mergeIntervals(intervals: Interval[]): Interval[] {
  const sorted = [...intervals].sort(
    (left, right) => left.startsAt.getTime() - right.startsAt.getTime()
  );
  const merged: Interval[] = [];

  for (const interval of sorted) {
    const previous = merged[merged.length - 1];

    if (!previous || previous.endsAt.getTime() < interval.startsAt.getTime()) {
      merged.push({ ...interval });
      continue;
    }

    if (interval.endsAt.getTime() > previous.endsAt.getTime()) {
      previous.endsAt = interval.endsAt;
    }
  }

  return merged;
}

function subtractBusyInterval(interval: Interval, busy: AppointmentBusyInterval): Interval[] {
  if (
    busy.endsAt.getTime() <= interval.startsAt.getTime() ||
    busy.startsAt.getTime() >= interval.endsAt.getTime()
  ) {
    return [interval];
  }

  const segments: Interval[] = [];

  if (busy.startsAt.getTime() > interval.startsAt.getTime()) {
    segments.push({
      startsAt: interval.startsAt,
      endsAt: new Date(Math.min(busy.startsAt.getTime(), interval.endsAt.getTime()))
    });
  }

  if (busy.endsAt.getTime() < interval.endsAt.getTime()) {
    segments.push({
      startsAt: new Date(Math.max(busy.endsAt.getTime(), interval.startsAt.getTime())),
      endsAt: interval.endsAt
    });
  }

  return segments.filter((segment) => segment.startsAt.getTime() < segment.endsAt.getTime());
}

function clampInterval(interval: Interval, bounds: Interval): Interval | null {
  const startsAt = new Date(Math.max(interval.startsAt.getTime(), bounds.startsAt.getTime()));
  const endsAt = new Date(Math.min(interval.endsAt.getTime(), bounds.endsAt.getTime()));

  if (startsAt.getTime() >= endsAt.getTime()) {
    return null;
  }

  return { startsAt, endsAt };
}

function resolvePublicRescheduleDurationMinutes(appointment: {
  startsAt: Date;
  endsAt: Date;
  offering: { duration: number | null };
}): number {
  return (
    appointment.offering.duration ??
    Math.ceil((appointment.endsAt.getTime() - appointment.startsAt.getTime()) / MS_PER_MINUTE)
  );
}
