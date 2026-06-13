import { BadRequestException, NotFoundException } from "@nestjs/common";
import type { ClientCreateDto, ClientUpdateDto } from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import {
  clientWithOfferingsInclude,
  type ClientWithOfferings
} from "../../common/mappers/client.mapper";
import type { PrismaService } from "../../prisma/prisma.service";

export interface ClientOfferingInput {
  offeringId: number;
  staffId?: number | null;
}

export const CLIENT_PROFILE_FIELDS = [
  "avatar",
  "name",
  "email",
  "language",
  "timeZone",
  "note",
  "publicNote",
  "telegram",
  "instagram",
  "whatsapp",
  "links"
] as const;

type ClientProfileField = (typeof CLIENT_PROFILE_FIELDS)[number];

export function pickClientProfile(
  parsed: ClientCreateDto
): Pick<ClientCreateDto, ClientProfileField>;
export function pickClientProfile(
  parsed: ClientUpdateDto
): Pick<ClientUpdateDto, ClientProfileField>;
export function pickClientProfile<T extends ClientCreateDto | ClientUpdateDto>(
  parsed: T
): Pick<T, ClientProfileField> {
  const result: Partial<Record<ClientProfileField, unknown>> = {};
  for (const key of CLIENT_PROFILE_FIELDS) {
    if (parsed[key] !== undefined) {
      result[key] = parsed[key];
    }
  }
  return result as Pick<T, ClientProfileField>;
}

export async function assertOfferingsOwned(
  tx: Prisma.TransactionClient,
  userId: number,
  offeringIds: number[]
): Promise<void> {
  if (offeringIds.length === 0) {
    return;
  }

  const count = await tx.offering.count({
    where: { userId, id: { in: offeringIds }, deletedAt: null }
  });

  if (count !== offeringIds.length) {
    throw new BadRequestException("One or more services are invalid");
  }
}

export async function assertStaffOwned(
  tx: Prisma.TransactionClient,
  userId: number,
  staffIds: number[]
): Promise<void> {
  const uniqueStaffIds = [...new Set(staffIds)];

  if (uniqueStaffIds.length === 0) {
    return;
  }

  const count = await tx.staff.count({
    where: { userId, id: { in: uniqueStaffIds } }
  });

  if (count !== uniqueStaffIds.length) {
    throw new BadRequestException("One or more staff members are invalid");
  }
}

export async function syncClientOfferings(
  tx: Prisma.TransactionClient,
  clientId: number,
  targets: ClientOfferingInput[]
): Promise<void> {
  const current = await tx.clientOffering.findMany({ where: { clientId } });
  const currentByOfferingId = new Map(current.map((row) => [row.offeringId, row]));
  const targetSet = new Set(targets.map((target) => target.offeringId));
  const toRemove = current.filter((row) => row.isActive && !targetSet.has(row.offeringId));
  const toRemoveIds = toRemove.map((row) => row.id);

  for (const target of targets) {
    const existing = currentByOfferingId.get(target.offeringId);

    if (!existing) {
      await tx.clientOffering.create({
        data: {
          clientId,
          offeringId: target.offeringId,
          staffId: target.staffId ?? null,
          balance: 0,
          customCurrency: null,
          customPrice: null,
          customPackages: null,
          customSubscriptionPlans: Prisma.DbNull,
          customPaymentInstructions: null,
          isActive: true
        }
      });
    } else {
      await tx.clientOffering.update({
        where: { id: existing.id },
        data: {
          isActive: true,
          ...(target.staffId !== undefined ? { staffId: target.staffId } : {})
        }
      });
    }
  }

  if (toRemoveIds.length > 0) {
    await tx.appointment.deleteMany({
      where: {
        participants: {
          some: { clientOfferingId: { in: toRemoveIds } },
          every: { clientOfferingId: { in: toRemoveIds } }
        }
      }
    });
  }

  for (const row of toRemove) {
    await tx.clientOffering.delete({ where: { id: row.id } });
  }

  if (toRemove.length > 0) {
    await tx.clientGroupMember.deleteMany({
      where: {
        clientId,
        group: { offeringId: { in: toRemove.map((row) => row.offeringId) } }
      }
    });
  }
}

export async function requireClient(
  tx: Prisma.TransactionClient,
  userId: number,
  id: number
): Promise<ClientWithOfferings> {
  const client = await tx.client.findFirst({
    where: { id, userId, archivedAt: null },
    include: clientWithOfferingsInclude
  });

  if (!client) {
    throw new NotFoundException("Client not found");
  }

  return client;
}

export async function assertClientOwnership(
  prisma: PrismaService,
  userId: number,
  id: number
): Promise<void> {
  const client = await prisma.client.findFirst({
    where: { id, userId, archivedAt: null },
    select: { id: true }
  });

  if (!client) {
    throw new NotFoundException("Client not found");
  }
}
