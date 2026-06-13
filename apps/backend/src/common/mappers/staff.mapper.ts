import {
  Currency,
  LANGUAGE,
  OfferingBillingMode,
  OfferingType,
  StaffCompensationMode,
  StaffEarningStatus,
  publicStaffAccessDtoSchema,
  publicStaffDtoSchema,
  staffDtoSchema,
  staffEarningDtoSchema,
  staffOfferingRateDtoSchema,
  workingHourOverridesSchema,
  workingHoursSchema,
  type PublicStaffAccessDto,
  type PublicStaffDto,
  type PublicStaffOfferingDto,
  type StaffDto,
  type StaffEarningDto,
  type StaffOfferingRateDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import type { Staff, StaffEarning, StaffOfferingRate } from "generated/prisma/client";
import { toPublicTokenSlug } from "../utils/generate-public-token";
import { parseClientLinks } from "./client.mapper";

export const DEFAULT_STAFF_CURRENCY = Currency.UAH;

function parseStaffWorkingHours(value: unknown) {
  const parsed = workingHoursSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

function parseStaffWorkingHourOverrides(value: unknown) {
  const parsed = workingHourOverridesSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

export const staffPublicInclude = {
  user: {
    select: {
      displayName: true,
      avatarUrl: true,
      publicSlug: true,
      cancellationPolicyHours: true,
      timeZone: true,
      appAccess: {
        select: {
          status: true,
          accessType: true,
          endsAt: true
        }
      }
    }
  },
  clientOfferings: {
    where: { isActive: true, client: { archivedAt: null } },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      client: { select: { id: true, name: true, avatar: true } },
      offering: {
        select: {
          id: true,
          title: true,
          type: true,
          billingMode: true,
          duration: true,
          isActive: true
        }
      }
    }
  },
  clientGroups: {
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      title: true,
      offeringId: true,
      links: true,
      offering: {
        select: {
          id: true,
          title: true,
          type: true,
          billingMode: true,
          duration: true,
          isActive: true
        }
      },
      members: {
        where: {
          client: { archivedAt: null }
        },
        orderBy: { createdAt: "asc" },
        select: { client: { select: { id: true, name: true, avatar: true } } }
      }
    }
  },
  offeringRates: {
    select: {
      offeringId: true,
      mode: true,
      value: true,
      offering: { select: { title: true, currency: true } }
    }
  }
} satisfies Prisma.StaffInclude;

export type StaffPublic = Prisma.StaffGetPayload<{ include: typeof staffPublicInclude }>;

export function toPublicStaffDto(staff: StaffPublic): PublicStaffDto {
  const offeringMap = new Map<number, PublicStaffOfferingDto>();

  const ensureOfferingBucket = (offering: {
    id: number;
    title: string;
    type: string;
    billingMode: string;
    duration: number | null;
    isActive: boolean;
  }): PublicStaffOfferingDto => {
    let bucket = offeringMap.get(offering.id);

    if (!bucket) {
      bucket = {
        id: offering.id,
        title: offering.title,
        type: offering.type as OfferingType,
        billingMode: offering.billingMode as OfferingBillingMode,
        duration: offering.duration,
        isActive: offering.isActive,
        clients: [],
        groups: []
      };
      offeringMap.set(offering.id, bucket);
    }

    return bucket;
  };

  for (const clientOffering of staff.clientOfferings) {
    const bucket = ensureOfferingBucket(clientOffering.offering);
    bucket.clients.push({
      id: clientOffering.client.id,
      name: clientOffering.client.name,
      avatar: clientOffering.client.avatar
    });
  }

  for (const group of staff.clientGroups) {
    if (!group.offering) {
      continue;
    }

    const bucket = ensureOfferingBucket(group.offering);
    bucket.groups.push({
      id: group.id,
      title: group.title,
      offeringId: group.offeringId,
      links: parseClientLinks(group.links),
      members: group.members.map((member) => ({
        id: member.client.id,
        name: member.client.name,
        avatar: member.client.avatar
      }))
    });
  }

  return publicStaffDtoSchema.parse({
    id: staff.id,
    publicToken: toPublicTokenSlug(staff.publicToken),
    name: staff.name,
    avatar: staff.avatar,
    email: staff.email,
    language: staff.language as LANGUAGE,
    timeZone: staff.timeZone,
    workingHours: parseStaffWorkingHours(staff.workingHours),
    workingHourOverrides: parseStaffWorkingHourOverrides(staff.workingHourOverrides),
    isGoogleLinked: staff.googleSub !== null,
    googleIdentity: staff.googleEmail
      ? {
          email: staff.googleEmail,
          displayName: staff.name
        }
      : null,
    owner: {
      displayName: staff.user.displayName,
      avatarUrl: staff.user.avatarUrl,
      publicSlug: staff.user.publicSlug,
      cancellationPolicyHours: staff.user.cancellationPolicyHours,
      timeZone: staff.user.timeZone
    },
    offerings: [...offeringMap.values()],
    compensations: staff.offeringRates.map((rate) =>
      toStaffOfferingRateDto({
        offeringId: rate.offeringId,
        offeringTitle: rate.offering.title,
        currency: rate.offering.currency,
        rate: { mode: rate.mode, value: rate.value }
      })
    )
  });
}

export function toPublicStaffAccessDto(
  staff: StaffPublic | null,
  isAccessGranted = false
): PublicStaffAccessDto {
  if (!staff) {
    return publicStaffAccessDtoSchema.parse({
      exists: false,
      isLinked: false,
      isAccessGranted: false,
      staff: null
    });
  }

  return publicStaffAccessDtoSchema.parse({
    exists: true,
    isLinked: staff.googleSub !== null,
    isAccessGranted,
    staff: {
      name: staff.name,
      publicToken: toPublicTokenSlug(staff.publicToken),
      language: staff.language as LANGUAGE,
      timeZone: staff.timeZone,
      owner: {
        displayName: staff.user.displayName,
        avatarUrl: staff.user.avatarUrl,
        publicSlug: staff.user.publicSlug
      }
    }
  });
}

export function toStaffDto(staff: Staff): StaffDto {
  return staffDtoSchema.parse({
    id: staff.id,
    userId: staff.userId,
    avatar: staff.avatar,
    name: staff.name,
    email: staff.email,
    telegram: staff.telegram,
    instagram: staff.instagram,
    whatsapp: staff.whatsapp,
    adminNote: staff.adminNote,
    createdAt: staff.createdAt,
    updatedAt: staff.updatedAt
  });
}

type StaffEarningWithContext = StaffEarning & {
  clientOffering: {
    client: { name: string };
    offering: { title: string };
  } | null;
};

export function toStaffEarningDto(earning: StaffEarningWithContext): StaffEarningDto {
  return staffEarningDtoSchema.parse({
    id: earning.id,
    staffId: earning.staffId,
    clientOfferingId: earning.clientOfferingId,
    clientName: earning.clientOffering?.client.name ?? null,
    offeringTitle: earning.clientOffering?.offering.title ?? null,
    unitsCount: earning.unitsCount,
    compensationMode: earning.compensationMode as StaffCompensationMode,
    commissionPercent:
      earning.commissionPercent === null ? null : Number(earning.commissionPercent),
    unitRate: earning.unitRate === null ? null : Number(earning.unitRate),
    amount: Number(earning.amount),
    currency: earning.currency,
    note: earning.note,
    status: earning.status as StaffEarningStatus,
    paidAt: earning.paidAt,
    createdAt: earning.createdAt
  });
}

export function toStaffOfferingRateDto(input: {
  offeringId: number;
  offeringTitle: string;
  currency: string;
  rate: Pick<StaffOfferingRate, "mode" | "value"> | null;
}): StaffOfferingRateDto {
  return staffOfferingRateDtoSchema.parse({
    offeringId: input.offeringId,
    offeringTitle: input.offeringTitle,
    currency: input.currency,
    // Unconfigured services default to a 0% commission.
    mode: input.rate ? (input.rate.mode as StaffCompensationMode) : StaffCompensationMode.Percent,
    value: input.rate ? Number(input.rate.value) : 0
  });
}
