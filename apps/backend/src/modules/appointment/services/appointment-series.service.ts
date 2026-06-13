import { ConflictException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import {
  AppointmentStatus,
  AppointmentType,
  addDaysToDateKey,
  datePartsToKey,
  getWeekdayFromDateKey,
  getZonedDateKey,
  getZonedTimeOfDay,
  zonedDateTimeToUtc,
  appointmentSeriesCreateDtoSchema,
  type AppointmentDto,
  type AppointmentRecurrenceDto,
  type AppointmentSeriesCreateDto,
  type AppointmentSeriesCreateResultDto,
  type AppointmentWeekdayTimeDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import {
  appointmentDetailsInclude,
  appointmentMapperExtend,
  type AppointmentWithDetails
} from "../../../common/mappers/appointment.mapper";
import { PrismaService } from "../../../prisma/prisma.service";
import { APPOINTMENT_ERRORS } from "../constants/appointment-errors.constants";
import { AppointmentRepository } from "../repositories/appointment.repository";

const SERIES_HORIZON_MONTHS = 3;
const TIME_OF_DAY_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

type SeriesSource = {
  offeringId: number;
  groupId: number | null;
  staffId: number | null;
  clientOfferingId: number | null;
  participantClientOfferingIds: number[];
};

type SeriesRecord = {
  id: number;
  userId: number;
  groupId: number | null;
  clientOfferingId: number | null;
  offeringId: number;
  type: AppointmentType;
  timeZone: string;
  weekdays: unknown;
  startTime: string;
  durationMinutes: number;
  startDateKey: string;
  endsBeforeDateKey: string | null;
  topic: string;
  note: string | null;
  publicNote: string | null;
};

type GenerateMode = "strict" | "lenient";
type WeekdayTime = AppointmentWeekdayTimeDto;

@Injectable()
export class AppointmentSeriesService {
  private readonly logger = new Logger(AppointmentSeriesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: AppointmentRepository
  ) {}

  async create(
    userId: number,
    payload: AppointmentSeriesCreateDto
  ): Promise<AppointmentSeriesCreateResultDto> {
    const parsedPayload = appointmentSeriesCreateDtoSchema.parse(payload);

    return this.prisma.$transaction(async (tx) => {
      const timeZone = await this.requireUserTimeZone(tx, userId);
      const source = await this.resolveSource(tx, userId, parsedPayload);
      const durationMinutes = getDurationMinutes(parsedPayload.startsAt, parsedPayload.endsAt);
      const weekdayTimes = getRecurrenceWeekdayTimes(
        parsedPayload.recurrence,
        getZonedTimeOfDay(parsedPayload.startsAt, timeZone)
      );
      const series = await tx.appointmentSeries.create({
        data: {
          userId,
          groupId: source.groupId,
          clientOfferingId: source.clientOfferingId,
          offeringId: source.offeringId,
          type: parsedPayload.type,
          timeZone,
          weekdays: weekdayTimes,
          startTime:
            weekdayTimes[0]?.startTime ?? getZonedTimeOfDay(parsedPayload.startsAt, timeZone),
          durationMinutes,
          startDateKey: getZonedDateKey(parsedPayload.startsAt, timeZone),
          topic: parsedPayload.topic,
          note: parsedPayload.note,
          publicNote: parsedPayload.publicNote
        }
      });

      const appointments = await this.generateForSeries(
        tx,
        normalizeSeries(series),
        "strict",
        source
      );

      return {
        appointments: appointments.map(appointmentMapperExtend.toDTO)
      };
    });
  }

  async generateRollingHorizon(now = new Date()): Promise<number> {
    const seriesList = await this.prisma.appointmentSeries.findMany({ orderBy: [{ id: "asc" }] });
    let createdCount = 0;

    for (const series of seriesList) {
      try {
        createdCount += await this.prisma.$transaction(async (tx) => {
          const appointments = await this.generateForSeries(
            tx,
            normalizeSeries(series),
            "lenient",
            undefined,
            now
          );
          return appointments.length;
        });
      } catch (error) {
        this.logger.error(
          `Failed to generate recurring appointments for series ${series.id}`,
          error instanceof Error ? error.stack : String(error)
        );
      }
    }

    return createdCount;
  }

  async splitAndCreateFollowing(
    tx: Prisma.TransactionClient,
    appointment: {
      id: number;
      userId: number;
      seriesId: number | null;
      seriesOccurrenceDateKey: string | null;
      startsAt: Date;
      endsAt: Date;
      groupId: number | null;
      offeringId: number;
      topic: string;
      note: string | null;
      publicNote: string | null;
    },
    next: {
      startsAt: Date;
      endsAt: Date;
      topic: string;
      note: string | null;
      publicNote: string | null;
      recurrence?: AppointmentRecurrenceDto;
    }
  ): Promise<AppointmentDto[]> {
    const series = await this.requireSeriesForAppointment(tx, appointment);
    const splitDateKey = requireSeriesOccurrenceDateKey(appointment);

    await this.stopSeriesBefore(tx, series.id, splitDateKey);
    const exceptionDateKeys = await this.listFollowingExceptionDateKeys(tx, series, splitDateKey);

    const source = await this.resolveSourceFromSeries(tx, series);
    const weekdayTimes = buildFollowingWeekdayTimes(series, next);
    const firstOccurrence = findFirstMatchingOccurrenceInWeek(
      splitDateKey,
      weekdayTimes,
      series.timeZone
    );
    const newSeriesOccurrenceDateKey =
      firstOccurrence?.dateKey ?? getZonedDateKey(next.startsAt, series.timeZone);
    const newSeriesStartTime =
      firstOccurrence?.startTime ?? getZonedTimeOfDay(next.startsAt, series.timeZone);
    const nextDurationMinutes = getDurationMinutes(next.startsAt, next.endsAt);
    const normalizedStartsAt = zonedDateTimeToUtc(
      newSeriesOccurrenceDateKey,
      newSeriesStartTime,
      series.timeZone
    );
    const normalizedEndsAt = new Date(normalizedStartsAt.getTime() + nextDurationMinutes * 60_000);
    const hasOverlap = await this.repo.hasOverlappingActiveAppointment(
      series.userId,
      {
        startsAt: normalizedStartsAt,
        endsAt: normalizedEndsAt,
        excludeAppointmentId: appointment.id,
        staffId: source.staffId
      },
      tx
    );

    if (hasOverlap) {
      throw new ConflictException(APPOINTMENT_ERRORS.OverlappingAppointment);
    }

    const newSeries = await tx.appointmentSeries.create({
      data: {
        userId: series.userId,
        groupId: series.groupId,
        clientOfferingId: series.clientOfferingId,
        offeringId: series.offeringId,
        type: series.type,
        timeZone: series.timeZone,
        weekdays: weekdayTimes,
        startTime: newSeriesStartTime,
        durationMinutes: nextDurationMinutes,
        startDateKey: newSeriesOccurrenceDateKey,
        topic: next.topic,
        note: next.note,
        publicNote: next.publicNote
      }
    });
    await this.copyExceptions(
      tx,
      newSeries.id,
      filterOccurrenceDateKeysForWeekdays(
        exceptionDateKeys,
        newSeriesOccurrenceDateKey,
        weekdayTimes
      )
    );

    await tx.appointment.update({
      where: { id: appointment.id },
      data: {
        seriesId: newSeries.id,
        seriesOccurrenceDateKey: newSeriesOccurrenceDateKey,
        startsAt: normalizedStartsAt,
        endsAt: normalizedEndsAt
      }
    });
    await this.moveFollowingAppointmentsToSeries(
      tx,
      series,
      newSeries.id,
      splitDateKey,
      newSeriesOccurrenceDateKey,
      weekdayTimes,
      nextDurationMinutes,
      appointment.id
    );

    const appointments = await this.generateForSeries(
      tx,
      normalizeSeries(newSeries),
      "strict",
      source
    );
    const selectedAppointment = await tx.appointment.findUnique({
      where: { id: appointment.id },
      include: appointmentDetailsInclude
    });

    return [
      ...(selectedAppointment ? [appointmentMapperExtend.toDTO(selectedAppointment)] : []),
      ...appointments.map(appointmentMapperExtend.toDTO)
    ];
  }

  async stopFollowing(
    tx: Prisma.TransactionClient,
    appointment: {
      id: number;
      seriesId: number | null;
      seriesOccurrenceDateKey: string | null;
      startsAt?: Date;
    },
    options: { keepSelected: boolean }
  ): Promise<void> {
    const series = await this.requireSeriesForAppointment(tx, appointment);
    const boundary = getFollowingBoundary(series, appointment);
    const stopDateKey = options.keepSelected
      ? addDaysToDateKey(boundary.dateKey, 1)
      : boundary.dateKey;

    await this.stopSeriesBefore(tx, series.id, stopDateKey);
    await this.deleteAppointmentsFrom(tx, series, stopDateKey, appointment.id, {
      actualStartsAtFrom: options.keepSelected ? undefined : boundary.startsAt
    });
  }

  async createSingleException(
    tx: Prisma.TransactionClient,
    appointment: { seriesId: number | null; seriesOccurrenceDateKey: string | null }
  ): Promise<void> {
    if (appointment.seriesId === null || appointment.seriesOccurrenceDateKey === null) {
      return;
    }

    await tx.appointmentSeriesException.upsert({
      where: {
        seriesId_occurrenceDateKey: {
          seriesId: appointment.seriesId,
          occurrenceDateKey: appointment.seriesOccurrenceDateKey
        }
      },
      update: {},
      create: {
        seriesId: appointment.seriesId,
        occurrenceDateKey: appointment.seriesOccurrenceDateKey
      }
    });
  }

  private async generateForSeries(
    tx: Prisma.TransactionClient,
    series: SeriesRecord,
    mode: GenerateMode,
    providedSource?: SeriesSource,
    now = new Date()
  ) {
    const source = providedSource ?? (await this.resolveSourceFromSeries(tx, series));
    const fromDateKey = maxDateKey(getZonedDateKey(now, series.timeZone), series.startDateKey);
    const horizonDateKey = addMonthsToDateKey(
      getZonedDateKey(now, series.timeZone),
      SERIES_HORIZON_MONTHS
    );
    const untilDateKey =
      series.endsBeforeDateKey === null
        ? horizonDateKey
        : minDateKey(horizonDateKey, series.endsBeforeDateKey);

    if (fromDateKey >= untilDateKey) {
      return [];
    }

    const weekdayTimesByWeekday = new Map(
      parseWeekdayTimes(series.weekdays, series.startTime).map((row) => [
        row.weekday,
        row.startTime
      ])
    );
    const exceptions = await tx.appointmentSeriesException.findMany({
      where: {
        seriesId: series.id,
        occurrenceDateKey: { gte: fromDateKey, lt: untilDateKey }
      },
      select: { occurrenceDateKey: true }
    });
    const exceptionDateKeys = new Set(exceptions.map((exception) => exception.occurrenceDateKey));
    const created: AppointmentWithDetails[] = [];

    for (
      let dateKey = fromDateKey;
      dateKey < untilDateKey;
      dateKey = addDaysToDateKey(dateKey, 1)
    ) {
      const startTime = weekdayTimesByWeekday.get(getWeekdayFromDateKey(dateKey));

      if (startTime === undefined || exceptionDateKeys.has(dateKey)) {
        continue;
      }

      const existing = await tx.appointment.findUnique({
        where: {
          seriesId_seriesOccurrenceDateKey: {
            seriesId: series.id,
            seriesOccurrenceDateKey: dateKey
          }
        },
        select: { id: true }
      });

      if (existing) {
        continue;
      }

      const startsAt = zonedDateTimeToUtc(dateKey, startTime, series.timeZone);
      const endsAt = new Date(startsAt.getTime() + series.durationMinutes * 60_000);
      const hasOverlap = await this.repo.hasOverlappingActiveAppointment(
        series.userId,
        { startsAt, endsAt, staffId: source.staffId },
        tx
      );

      if (hasOverlap) {
        if (mode === "strict") {
          throw new ConflictException(APPOINTMENT_ERRORS.OverlappingAppointment);
        }

        await this.recordSkippedOccurrence(tx, series.id, dateKey);
        this.logger.warn(
          `Skipped recurring occurrence ${series.id}:${dateKey} because it overlaps`
        );
        continue;
      }

      try {
        const appointment = await tx.appointment.create({
          data: {
            userId: series.userId,
            groupId: source.groupId,
            offeringId: source.offeringId,
            staffId: source.staffId,
            seriesId: series.id,
            seriesOccurrenceDateKey: dateKey,
            type: series.type,
            startsAt,
            endsAt,
            topic: series.topic,
            note: series.note,
            publicNote: series.publicNote,
            participants: {
              create: source.participantClientOfferingIds.map((clientOfferingId) => ({
                clientOfferingId
              }))
            }
          },
          include: appointmentDetailsInclude
        });

        created.push(appointment);
      } catch (error) {
        if (isUniqueConstraintError(error)) {
          continue;
        }

        throw error;
      }
    }

    await tx.appointmentSeries.update({
      where: { id: series.id },
      data: { lastGeneratedUntilDateKey: untilDateKey }
    });

    return created;
  }

  private async resolveSource(
    tx: Prisma.TransactionClient,
    userId: number,
    payload: AppointmentSeriesCreateDto
  ): Promise<SeriesSource> {
    if (payload.type === AppointmentType.Individual) {
      if (payload.clientOfferingId === undefined) {
        throw new ConflictException(APPOINTMENT_ERRORS.ClientServiceRequired);
      }

      const clientOffering = await this.repo.requireActiveIndividualClientOffering(
        userId,
        payload.clientOfferingId,
        tx
      );

      return {
        offeringId: clientOffering.offeringId,
        groupId: null,
        staffId: clientOffering.staffId,
        clientOfferingId: clientOffering.id,
        participantClientOfferingIds: [clientOffering.id]
      };
    }

    if (payload.groupId === undefined) {
      throw new ConflictException(APPOINTMENT_ERRORS.GroupRequired);
    }

    const groupSource = await this.repo.requireGroupAppointmentSource(userId, payload.groupId, tx);

    return {
      offeringId: groupSource.offeringId,
      groupId: groupSource.groupId,
      staffId: groupSource.staffId,
      clientOfferingId: null,
      participantClientOfferingIds: groupSource.participantClientOfferingIds
    };
  }

  private async resolveSourceFromSeries(
    tx: Prisma.TransactionClient,
    series: SeriesRecord
  ): Promise<SeriesSource> {
    if (series.type === AppointmentType.Individual) {
      if (series.clientOfferingId === null) {
        throw new NotFoundException(APPOINTMENT_ERRORS.ClientOfferingNotFound);
      }

      const clientOffering = await this.repo.requireActiveIndividualClientOffering(
        series.userId,
        series.clientOfferingId,
        tx
      );

      return {
        offeringId: clientOffering.offeringId,
        groupId: null,
        staffId: clientOffering.staffId,
        clientOfferingId: clientOffering.id,
        participantClientOfferingIds: [clientOffering.id]
      };
    }

    if (series.groupId === null) {
      throw new NotFoundException(APPOINTMENT_ERRORS.GroupNotFound);
    }

    const groupSource = await this.repo.requireGroupAppointmentSource(
      series.userId,
      series.groupId,
      tx
    );

    return {
      offeringId: groupSource.offeringId,
      groupId: groupSource.groupId,
      staffId: groupSource.staffId,
      clientOfferingId: null,
      participantClientOfferingIds: groupSource.participantClientOfferingIds
    };
  }

  private async requireUserTimeZone(tx: Prisma.TransactionClient, userId: number): Promise<string> {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { timeZone: true } });

    if (!user) {
      throw new NotFoundException(APPOINTMENT_ERRORS.UserNotFound);
    }

    return user.timeZone;
  }

  private async requireSeriesForAppointment(
    tx: Prisma.TransactionClient,
    appointment: { seriesId: number | null; seriesOccurrenceDateKey: string | null }
  ): Promise<SeriesRecord> {
    if (appointment.seriesId === null || appointment.seriesOccurrenceDateKey === null) {
      throw new ConflictException(APPOINTMENT_ERRORS.NotFound);
    }

    const series = await tx.appointmentSeries.findUnique({ where: { id: appointment.seriesId } });

    if (!series) {
      throw new NotFoundException(APPOINTMENT_ERRORS.NotFound);
    }

    return normalizeSeries(series);
  }

  private async stopSeriesBefore(
    tx: Prisma.TransactionClient,
    seriesId: number,
    endsBeforeDateKey: string
  ): Promise<void> {
    await tx.appointmentSeries.update({
      where: { id: seriesId },
      data: { endsBeforeDateKey }
    });
  }

  private async deleteAppointmentsFrom(
    tx: Prisma.TransactionClient,
    series: SeriesRecord,
    fromDateKey: string,
    excludeAppointmentId?: number,
    options: {
      actualStartsAtFrom?: Date;
      onlyGenerated?: boolean;
    } = {}
  ): Promise<void> {
    const candidates = await tx.appointment.findMany({
      where: {
        seriesId: series.id,
        OR: [
          { seriesOccurrenceDateKey: { gte: fromDateKey } },
          ...(options.actualStartsAtFrom ? [{ startsAt: { gte: options.actualStartsAtFrom } }] : [])
        ],
        status: { in: [AppointmentStatus.Scheduled, AppointmentStatus.Cancelled] },
        ...(excludeAppointmentId !== undefined ? { id: { not: excludeAppointmentId } } : {}),
        balanceTransactions: { none: {} }
      },
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
        seriesOccurrenceDateKey: true
      }
    });

    const idsToDelete = candidates
      .filter(
        (appointment) =>
          options.onlyGenerated !== true || isGeneratedSeriesOccurrence(appointment, series)
      )
      .map((appointment) => appointment.id);

    if (idsToDelete.length === 0) {
      return;
    }

    await tx.appointment.deleteMany({
      where: {
        id: { in: idsToDelete }
      }
    });
  }

  private async listFollowingExceptionDateKeys(
    tx: Prisma.TransactionClient,
    series: SeriesRecord,
    fromDateKey: string
  ): Promise<string[]> {
    const exceptions = await tx.appointmentSeriesException.findMany({
      where: {
        seriesId: series.id,
        occurrenceDateKey: { gte: fromDateKey }
      },
      select: { occurrenceDateKey: true }
    });

    return exceptions.map((exception) => exception.occurrenceDateKey).sort();
  }

  private async copyExceptions(
    tx: Prisma.TransactionClient,
    seriesId: number,
    occurrenceDateKeys: string[]
  ): Promise<void> {
    const uniqueDateKeys = [...new Set(occurrenceDateKeys)];

    if (uniqueDateKeys.length === 0) {
      return;
    }

    await tx.appointmentSeriesException.createMany({
      data: uniqueDateKeys.map((occurrenceDateKey) => ({ seriesId, occurrenceDateKey })),
      skipDuplicates: true
    });
  }

  private async moveFollowingAppointmentsToSeries(
    tx: Prisma.TransactionClient,
    sourceSeries: SeriesRecord,
    targetSeriesId: number,
    sourceFromDateKey: string,
    targetAfterDateKey: string,
    weekdayTimes: WeekdayTime[],
    durationMinutes: number,
    excludeAppointmentId: number
  ): Promise<void> {
    const candidates = await tx.appointment.findMany({
      where: {
        seriesId: sourceSeries.id,
        seriesOccurrenceDateKey: { gt: sourceFromDateKey },
        id: { not: excludeAppointmentId },
        status: { in: [AppointmentStatus.Scheduled, AppointmentStatus.Cancelled] },
        balanceTransactions: { none: {} }
      },
      select: {
        id: true,
        staffId: true,
        startsAt: true,
        endsAt: true,
        seriesOccurrenceDateKey: true
      },
      orderBy: [{ seriesOccurrenceDateKey: "asc" }, { id: "asc" }]
    });
    let nextOccurrence = findNextOccurrenceAfter(targetAfterDateKey, weekdayTimes);

    for (const candidate of candidates) {
      if (nextOccurrence === null) {
        break;
      }

      if (candidate.seriesOccurrenceDateKey === null) {
        continue;
      }

      const startsAt = zonedDateTimeToUtc(
        nextOccurrence.dateKey,
        nextOccurrence.startTime,
        sourceSeries.timeZone
      );
      const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);
      const hasOverlap = await this.repo.hasOverlappingActiveAppointment(
        sourceSeries.userId,
        { startsAt, endsAt, excludeAppointmentId: candidate.id, staffId: candidate.staffId },
        tx
      );

      if (hasOverlap) {
        throw new ConflictException(APPOINTMENT_ERRORS.OverlappingAppointment);
      }

      await tx.appointment.update({
        where: { id: candidate.id },
        data: {
          seriesId: targetSeriesId,
          seriesOccurrenceDateKey: nextOccurrence.dateKey,
          startsAt,
          endsAt,
          clientReminderSentAt: null,
          completionManuallyUnmarkedAt: null
        }
      });
      nextOccurrence = findNextOccurrenceAfter(nextOccurrence.dateKey, weekdayTimes);
    }
  }

  private async recordSkippedOccurrence(
    tx: Prisma.TransactionClient,
    seriesId: number,
    occurrenceDateKey: string
  ): Promise<void> {
    await tx.appointmentSeriesException.upsert({
      where: {
        seriesId_occurrenceDateKey: {
          seriesId,
          occurrenceDateKey
        }
      },
      update: {},
      create: {
        seriesId,
        occurrenceDateKey
      }
    });
  }
}

function getDurationMinutes(startsAt: Date, endsAt: Date): number {
  return Math.ceil((endsAt.getTime() - startsAt.getTime()) / 60_000);
}

function normalizeWeekdayTimes(weekdayTimes: WeekdayTime[]): WeekdayTime[] {
  const byWeekday = new Map<number, WeekdayTime>();

  weekdayTimes.forEach((row) => {
    if (!byWeekday.has(row.weekday)) {
      byWeekday.set(row.weekday, row);
    }
  });

  return [...byWeekday.values()].sort((left, right) => left.weekday - right.weekday);
}

function parseWeekdayTimes(value: unknown, fallbackStartTime: string): WeekdayTime[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return normalizeWeekdayTimes(
    value
      .map((item) => {
        if (Number.isInteger(item) && item >= 0 && item <= 6) {
          return { weekday: item, startTime: fallbackStartTime };
        }

        if (typeof item === "object" && item !== null && "weekday" in item && "startTime" in item) {
          const weekday = Number(item.weekday);
          const startTime = String(item.startTime);

          if (
            Number.isInteger(weekday) &&
            weekday >= 0 &&
            weekday <= 6 &&
            TIME_OF_DAY_REGEX.test(startTime)
          ) {
            return { weekday, startTime };
          }
        }

        return null;
      })
      .filter((item): item is WeekdayTime => item !== null)
  );
}

function getRecurrenceWeekdayTimes(
  recurrence: AppointmentRecurrenceDto,
  fallbackStartTime: string
): WeekdayTime[] {
  if (recurrence.weekdayTimes !== undefined && recurrence.weekdayTimes.length > 0) {
    return normalizeWeekdayTimes(recurrence.weekdayTimes);
  }

  return normalizeWeekdayTimes(
    recurrence.weekdays.map((weekday) => ({ weekday, startTime: fallbackStartTime }))
  );
}

function buildFollowingWeekdayTimes(
  series: SeriesRecord,
  next: {
    startsAt: Date;
    recurrence?: AppointmentRecurrenceDto;
  }
): WeekdayTime[] {
  const nextStartTime = getZonedTimeOfDay(next.startsAt, series.timeZone);

  if (next.recurrence) {
    return getRecurrenceWeekdayTimes(next.recurrence, nextStartTime);
  }

  const nextDateKey = getZonedDateKey(next.startsAt, series.timeZone);
  const nextWeekday = getWeekdayFromDateKey(nextDateKey);
  const weekdayTimes = parseWeekdayTimes(series.weekdays, series.startTime);

  return normalizeWeekdayTimes(
    weekdayTimes.some((row) => row.weekday === nextWeekday)
      ? weekdayTimes.map((row) =>
          row.weekday === nextWeekday ? { ...row, startTime: nextStartTime } : row
        )
      : [...weekdayTimes, { weekday: nextWeekday, startTime: nextStartTime }]
  );
}

function filterOccurrenceDateKeysForWeekdays(
  dateKeys: string[],
  fromDateKey: string,
  weekdayTimes: WeekdayTime[]
): string[] {
  const weekdays = new Set(weekdayTimes.map((row) => row.weekday));

  return dateKeys.filter(
    (dateKey) => dateKey >= fromDateKey && weekdays.has(getWeekdayFromDateKey(dateKey))
  );
}

function isGeneratedSeriesOccurrence(
  appointment: {
    startsAt: Date;
    endsAt: Date;
    seriesOccurrenceDateKey: string | null;
  },
  series: SeriesRecord
): boolean {
  if (appointment.seriesOccurrenceDateKey === null) {
    return false;
  }

  const occurrenceWeekday = getWeekdayFromDateKey(appointment.seriesOccurrenceDateKey);
  const startTime = parseWeekdayTimes(series.weekdays, series.startTime).find(
    (row) => row.weekday === occurrenceWeekday
  )?.startTime;

  if (startTime === undefined) {
    return false;
  }

  const actualDateKey = getZonedDateKey(appointment.startsAt, series.timeZone);
  const actualStartTime = getZonedTimeOfDay(appointment.startsAt, series.timeZone);
  const actualDurationMinutes = getDurationMinutes(appointment.startsAt, appointment.endsAt);

  return (
    actualDateKey === appointment.seriesOccurrenceDateKey &&
    actualStartTime === startTime &&
    actualDurationMinutes === series.durationMinutes
  );
}

function getFollowingBoundary(
  series: SeriesRecord,
  appointment: {
    startsAt?: Date;
    seriesOccurrenceDateKey: string | null;
  }
): { dateKey: string; startsAt?: Date } {
  if (appointment.startsAt === undefined) {
    return { dateKey: requireSeriesOccurrenceDateKey(appointment) };
  }

  return {
    dateKey: getZonedDateKey(appointment.startsAt, series.timeZone),
    startsAt: appointment.startsAt
  };
}

function findFirstMatchingOccurrenceInWeek(
  dateKey: string,
  weekdayTimes: WeekdayTime[],
  timeZone: string
): { dateKey: string; startTime: string } | null {
  const candidates = buildOccurrenceWeekCandidates(dateKey, weekdayTimes);
  const now = new Date();

  for (const candidate of candidates) {
    const startsAt = zonedDateTimeToUtc(candidate.dateKey, candidate.startTime, timeZone);

    if (startsAt.getTime() >= now.getTime()) {
      return candidate;
    }
  }

  const firstCandidate = candidates[0];

  return firstCandidate
    ? {
        ...firstCandidate,
        dateKey: addDaysToDateKey(firstCandidate.dateKey, 7)
      }
    : null;
}

function buildOccurrenceWeekCandidates(
  dateKey: string,
  weekdayTimes: WeekdayTime[]
): { dateKey: string; startTime: string }[] {
  const weekStartDateKey = getMondayWeekStartDateKey(dateKey);

  return weekdayTimes
    .map((row) => ({
      dateKey: addDaysToDateKey(weekStartDateKey, weekdayToMondayOffset(row.weekday)),
      startTime: row.startTime
    }))
    .sort((left, right) => {
      const dateDiff = left.dateKey.localeCompare(right.dateKey);

      return dateDiff === 0 ? left.startTime.localeCompare(right.startTime) : dateDiff;
    });
}

function findNextOccurrenceAfter(
  dateKey: string,
  weekdayTimes: WeekdayTime[]
): { dateKey: string; startTime: string } | null {
  const startTimesByWeekday = new Map(weekdayTimes.map((row) => [row.weekday, row.startTime]));

  for (let offset = 1; offset <= 14; offset += 1) {
    const candidateDateKey = addDaysToDateKey(dateKey, offset);
    const startTime = startTimesByWeekday.get(getWeekdayFromDateKey(candidateDateKey));

    if (startTime !== undefined) {
      return { dateKey: candidateDateKey, startTime };
    }
  }

  return null;
}

function getMondayWeekStartDateKey(dateKey: string): string {
  const weekday = getWeekdayFromDateKey(dateKey);

  return addDaysToDateKey(dateKey, weekday === 0 ? -6 : 1 - weekday);
}

function weekdayToMondayOffset(weekday: number): number {
  return weekday === 0 ? 6 : weekday - 1;
}

function normalizeSeries(series: Omit<SeriesRecord, "type"> & { type: unknown }): SeriesRecord {
  return {
    ...series,
    type: series.type as AppointmentType
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function requireSeriesOccurrenceDateKey(appointment: {
  seriesOccurrenceDateKey: string | null;
}): string {
  if (appointment.seriesOccurrenceDateKey === null) {
    throw new ConflictException(APPOINTMENT_ERRORS.NotFound);
  }

  return appointment.seriesOccurrenceDateKey;
}

function maxDateKey(left: string, right: string): string {
  return left >= right ? left : right;
}

function minDateKey(left: string, right: string): string {
  return left <= right ? left : right;
}

function addMonthsToDateKey(dateKey: string, months: number): string {
  const [year = 0, month = 1, day = 1] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + months, day));

  return datePartsToKey({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate()
  });
}
