import { ConflictException, NotFoundException } from "@nestjs/common";
import type { Offering } from "generated/prisma/client";
import type { PrismaService } from "../../prisma/prisma.service";

export type OfferingDeleteMode = "hard" | "soft";

export async function ensureOfferingOwnership(
  prisma: PrismaService,
  userId: number,
  offeringId: number
): Promise<Offering> {
  const offering = await prisma.offering.findFirst({
    where: { id: offeringId, userId, deletedAt: null }
  });

  if (!offering) {
    throw new NotFoundException("Offering not found");
  }

  return offering;
}

export async function resolveOfferingDeleteMode(
  prisma: PrismaService,
  offeringId: number
): Promise<OfferingDeleteMode> {
  const clientOfferingsCount = await prisma.clientOffering.count({
    where: { offeringId }
  });

  if (clientOfferingsCount > 0) {
    throw new ConflictException("You cannot delete this service while clients are linked to it");
  }

  const appointmentsCount = await prisma.appointment.count({
    where: { offeringId }
  });

  return appointmentsCount > 0 ? "soft" : "hard";
}
