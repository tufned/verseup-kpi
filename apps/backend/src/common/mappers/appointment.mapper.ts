import {
  AppointmentStatus,
  AppointmentType,
  BalanceTransactionReason,
  Currency,
  OfferingBillingMode,
  OfferingType,
  StaffCompensationMode,
  getWeekdayFromDateKey,
  getZonedDateKey,
  getZonedTimeOfDay,
  appointmentMapper
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import clientMapperExtend, {
  clientOfferingDetailsInclude,
  clientWithOfferingsInclude,
  parseClientLinks,
  toClientOfferingDetailsDTO
} from "./client.mapper";
import { parseSubscriptionPlans } from "./offering.mapper";

export const appointmentDetailsInclude = {
  user: {
    select: {
      email: true,
      displayName: true,
      timeZone: true
    }
  },
  offering: {
    include: {
      staffRates: {
        select: {
          staffId: true,
          offeringId: true,
          mode: true,
          value: true
        }
      }
    }
  },
  group: true,
  staff: {
    select: {
      id: true,
      name: true,
      avatar: true,
      googleEmail: true,
      timeZone: true,
      publicToken: true
    }
  },
  series: true,
  balanceTransactions: {
    where: {
      reason: {
        in: [BalanceTransactionReason.LateCancellation, BalanceTransactionReason.LateReschedule]
      }
    },
    select: {
      id: true
    }
  },
  participants: {
    orderBy: {
      id: "asc"
    },
    include: {
      clientOffering: {
        include: {
          ...clientOfferingDetailsInclude,
          client: {
            include: clientWithOfferingsInclude
          }
        }
      }
    }
  }
} satisfies Prisma.AppointmentInclude;

export type AppointmentWithDetails = Prisma.AppointmentGetPayload<{
  include: typeof appointmentDetailsInclude;
}>;

export const appointmentMapperExtend = {
  ...appointmentMapper,

  toDTO: (appointment: AppointmentWithDetails) =>
    appointmentMapper.toDTO({
      ...appointment,
      type: appointment.type as AppointmentType,
      status: appointment.status as AppointmentStatus,
      offering: {
        ...appointment.offering,
        type: appointment.offering.type as OfferingType,
        billingMode: appointment.offering.billingMode as OfferingBillingMode,
        currency: appointment.offering.currency as Currency,
        subscriptionPlans: parseSubscriptionPlans(appointment.offering.subscriptionPlans)
      },
      group:
        appointment.group === null
          ? null
          : {
              ...appointment.group,
              links: parseClientLinks(appointment.group.links)
            },
      staff: appointment.staff
        ? {
            id: appointment.staff.id,
            name: appointment.staff.name,
            avatar: appointment.staff.avatar
          }
        : null,
      staffCompensation: toAppointmentStaffCompensationDTO(appointment),
      series: toAppointmentSeriesSnapshotDTO(appointment.series),
      isSeriesOverride: isSeriesOverride(appointment),
      cancellationPolicyApplied: appointment.balanceTransactions.length > 0,
      completionManuallyUnmarked: appointment.completionManuallyUnmarkedAt !== null,
      participants: appointment.participants.map((participant) => ({
        ...participant,
        client: clientMapperExtend.toDTO(participant.clientOffering.client),
        clientOffering: toClientOfferingDetailsDTO(participant.clientOffering)
      }))
    }),

  toPublicClientDTO: (appointment: AppointmentWithDetails, clientId: number) => {
    const dto = appointmentMapperExtend.toDTO(appointment);

    return {
      ...dto,
      note: null,
      staff: null,
      staffCompensation: null,
      group:
        dto.group === null
          ? null
          : {
              ...dto.group,
              note: null,
              links: []
            },
      participants: dto.participants
        .filter(
          (participant) => dto.type === AppointmentType.Group || participant.client.id === clientId
        )
        .map((participant) => ({
          ...participant,
          client: {
            ...participant.client,
            email: null,
            note: null,
            telegram: null,
            instagram: null,
            whatsapp: null,
            links: [],
            offerings: []
          }
        }))
    };
  }
};

function toAppointmentStaffCompensationDTO(appointment: AppointmentWithDetails) {
  if (!appointment.staff) {
    return null;
  }

  const rate = appointment.offering.staffRates.find(
    (offeringRate) =>
      offeringRate.staffId === appointment.staffId &&
      offeringRate.offeringId === appointment.offeringId
  );

  if (!rate) {
    return null;
  }

  const value = Number(rate.value);
  const mode = rate.mode as StaffCompensationMode;
  const firstParticipantOffering = appointment.participants[0]?.clientOffering;
  const effectiveCurrency = (firstParticipantOffering?.customCurrency ??
    appointment.offering.currency) as Currency;

  if (mode === StaffCompensationMode.Fixed) {
    return {
      mode,
      value,
      amount: value,
      currency: effectiveCurrency
    };
  }

  const effectivePrice = Number(
    firstParticipantOffering?.customPrice ?? appointment.offering.price
  );

  return {
    mode,
    value,
    amount: Math.round(effectivePrice * value) / 100,
    currency: effectiveCurrency
  };
}

type AppointmentSeriesSnapshotSource = NonNullable<AppointmentWithDetails["series"]>;

type WeekdayTime = {
  weekday: number;
  startTime: string;
};

function toAppointmentSeriesSnapshotDTO(series: AppointmentSeriesSnapshotSource | null) {
  if (series === null) {
    return null;
  }

  const weekdayTimes = parseWeekdayTimes(series.weekdays, series.startTime);

  return {
    id: series.id,
    timeZone: series.timeZone,
    weekdays: weekdayTimes.map((row) => row.weekday),
    weekdayTimes,
    startTime: series.startTime,
    durationMinutes: series.durationMinutes,
    startDateKey: series.startDateKey,
    endsBeforeDateKey: series.endsBeforeDateKey
  };
}

function isSeriesOverride(appointment: AppointmentWithDetails): boolean {
  if (appointment.series === null || appointment.seriesOccurrenceDateKey === null) {
    return false;
  }

  const weekdayTimes = parseWeekdayTimes(appointment.series.weekdays, appointment.series.startTime);
  const occurrenceWeekday = getWeekdayFromDateKey(appointment.seriesOccurrenceDateKey);
  const expected = weekdayTimes.find((row) => row.weekday === occurrenceWeekday);

  if (!expected) {
    return true;
  }

  const actualDateKey = getZonedDateKey(appointment.startsAt, appointment.series.timeZone);
  const actualStartTime = getZonedTimeOfDay(appointment.startsAt, appointment.series.timeZone);
  const actualDurationMinutes = Math.round(
    (appointment.endsAt.getTime() - appointment.startsAt.getTime()) / 60_000
  );

  return (
    actualDateKey !== appointment.seriesOccurrenceDateKey ||
    actualStartTime !== expected.startTime ||
    actualDurationMinutes !== appointment.series.durationMinutes
  );
}

function parseWeekdayTimes(value: unknown, fallbackStartTime: string): WeekdayTime[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const rows = value
    .map((item) => {
      if (typeof item === "number") {
        return { weekday: item, startTime: fallbackStartTime };
      }

      if (typeof item === "object" && item !== null && "weekday" in item && "startTime" in item) {
        const weekday = Number(item.weekday);
        const startTime = String(item.startTime);

        if (Number.isInteger(weekday) && weekday >= 0 && weekday <= 6) {
          return { weekday, startTime };
        }
      }

      return null;
    })
    .filter((item): item is WeekdayTime => item !== null);

  const byWeekday = new Map<number, WeekdayTime>();

  rows.forEach((row) => {
    if (!byWeekday.has(row.weekday)) {
      byWeekday.set(row.weekday, row);
    }
  });

  return [...byWeekday.values()].sort((left, right) => left.weekday - right.weekday);
}
