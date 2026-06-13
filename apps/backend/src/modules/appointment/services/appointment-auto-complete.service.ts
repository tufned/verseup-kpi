import { Injectable } from "@nestjs/common";
import { AppointmentStatus, BalanceTransactionReason } from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import { AppointmentRepository } from "../repositories/appointment.repository";
import { AppointmentChargeService } from "./appointment-charge.service";

@Injectable()
export class AppointmentAutoCompleteService {
  constructor(
    private readonly repo: AppointmentRepository,
    private readonly chargeService: AppointmentChargeService
  ) {}

  async run(
    tx: Prisma.TransactionClient,
    userId: number,
    appointmentIds?: number[]
  ): Promise<void> {
    const now = new Date();
    const appointments = await this.repo.findElapsedScheduled(userId, now, tx, appointmentIds);

    for (const appointment of appointments) {
      const result = await tx.appointment.updateMany({
        where: {
          id: appointment.id,
          userId,
          status: AppointmentStatus.Scheduled,
          completionManuallyUnmarkedAt: appointment.completionManuallyUnmarkedAt,
          endsAt: { lte: now }
        },
        data: {
          status: AppointmentStatus.Completed,
          completionManuallyUnmarkedAt: null
        }
      });

      if (result.count !== 1) {
        continue;
      }

      await this.chargeService.chargeParticipants(
        tx,
        appointment,
        BalanceTransactionReason.AppointmentCompleted,
        -1
      );
    }
  }
}
