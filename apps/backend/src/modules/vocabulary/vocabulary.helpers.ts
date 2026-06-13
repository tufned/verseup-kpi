import { NotFoundException } from "@nestjs/common";
import type { VocabularyCard, VocabularySet } from "generated/prisma/client";
import type { PrismaService } from "../../prisma/prisma.service";

export async function ensureSetOwnership(
  prisma: PrismaService,
  userId: number,
  setId: number
): Promise<VocabularySet> {
  const set = await prisma.vocabularySet.findFirst({
    where: { id: setId, userId, deletedAt: null }
  });

  if (!set) {
    throw new NotFoundException("Vocabulary set not found");
  }

  return set;
}

export async function ensureCardOwnership(
  prisma: PrismaService,
  userId: number,
  cardId: number
): Promise<VocabularyCard> {
  const card = await prisma.vocabularyCard.findFirst({
    where: { id: cardId, set: { userId, deletedAt: null } }
  });

  if (!card) {
    throw new NotFoundException("Vocabulary card not found");
  }

  return card;
}

export async function ensureAppointmentsOwnership(
  prisma: PrismaService,
  userId: number,
  appointmentIds: number[]
): Promise<void> {
  if (appointmentIds.length === 0) {
    return;
  }

  const uniqueIds = [...new Set(appointmentIds)];
  const count = await prisma.appointment.count({
    where: { id: { in: uniqueIds }, userId }
  });

  if (count !== uniqueIds.length) {
    throw new NotFoundException("Appointment not found");
  }
}
