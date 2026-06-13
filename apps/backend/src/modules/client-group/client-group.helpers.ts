import { BadRequestException, ConflictException, NotFoundException } from "@nestjs/common";
import { OfferingBillingMode, OfferingType } from "@verseup/core";
import { Prisma, type ClientGroup } from "generated/prisma/client";
import type { PrismaService } from "../../prisma/prisma.service";

export async function ensureGroupOwnership(
  prisma: PrismaService,
  userId: number,
  groupId: number
): Promise<ClientGroup> {
  const group = await prisma.clientGroup.findFirst({ where: { id: groupId, userId } });

  if (!group) {
    throw new NotFoundException("Group not found");
  }

  return group;
}

export async function ensureClientOwnership(
  prisma: PrismaService,
  userId: number,
  clientId: number
): Promise<void> {
  const client = await prisma.client.findFirst({
    where: { id: clientId, userId, archivedAt: null },
    select: { id: true }
  });

  if (!client) {
    throw new NotFoundException("Client not found");
  }
}

export async function ensureGroupOffering(
  prisma: PrismaService,
  userId: number,
  offeringId: number
): Promise<void> {
  const offering = await prisma.offering.findFirst({
    where: { id: offeringId, userId, deletedAt: null },
    select: { id: true, type: true, billingMode: true }
  });

  if (!offering) {
    throw new NotFoundException("Offering not found");
  }

  if (offering.type !== OfferingType.Group) {
    throw new BadRequestException("Only group offerings can be linked to groups");
  }

  if (offering.billingMode !== OfferingBillingMode.Package) {
    throw new BadRequestException("Subscription services cannot be linked to groups");
  }
}

export async function resolveGroupOfferingId(
  prisma: PrismaService,
  userId: number,
  groupId: number
): Promise<number> {
  const group = await ensureGroupOwnership(prisma, userId, groupId);

  if (group.offeringId === null) {
    throw new BadRequestException("Group is missing an offering");
  }

  return group.offeringId;
}

export async function assertNotAlreadyMember(
  tx: Prisma.TransactionClient,
  groupId: number,
  clientId: number
): Promise<void> {
  const existing = await tx.clientGroupMember.findUnique({
    where: { groupId_clientId: { groupId, clientId } }
  });

  if (existing) {
    throw new ConflictException("Client is already a member of this group");
  }
}

export async function assertNoConflictingMembership(
  tx: Prisma.TransactionClient,
  clientId: number,
  offeringId: number
): Promise<void> {
  const conflict = await tx.clientGroupMember.findFirst({
    where: {
      clientId,
      group: { offeringId }
    },
    select: { id: true }
  });

  if (conflict) {
    throw new ConflictException("Client is already in another group for this offering");
  }
}

export async function activateClientOffering(
  tx: Prisma.TransactionClient,
  clientId: number,
  offeringId: number
): Promise<void> {
  const existing = await tx.clientOffering.findUnique({
    where: { clientId_offeringId: { clientId, offeringId } }
  });

  if (!existing) {
    await tx.clientOffering.create({
      data: {
        clientId,
        offeringId,
        balance: 0,
        customCurrency: null,
        customPrice: null,
        customPackages: null,
        customSubscriptionPlans: Prisma.DbNull,
        isActive: true
      }
    });
    return;
  }

  if (!existing.isActive) {
    await tx.clientOffering.update({
      where: { id: existing.id },
      data: { isActive: true }
    });
  }
}
