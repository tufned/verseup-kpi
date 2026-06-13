import { ConflictException } from "@nestjs/common";
import { AppointmentStatus } from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import { APPOINTMENT_ERRORS } from "../constants/appointment-errors.constants";

export async function updateScheduledOrThrow(
  tx: Prisma.TransactionClient,
  userId: number,
  appointmentId: number,
  data: Prisma.AppointmentUpdateManyMutationInput
): Promise<void> {
  const result = await tx.appointment.updateMany({
    where: { id: appointmentId, userId, status: AppointmentStatus.Scheduled },
    data
  });

  ensureAffectedSingleRow(result, APPOINTMENT_ERRORS.NoLongerScheduled);
}

export function ensureAffectedSingleRow(result: { count: number }, errorMessage: string): void {
  if (result.count !== 1) {
    throw new ConflictException(errorMessage);
  }
}
