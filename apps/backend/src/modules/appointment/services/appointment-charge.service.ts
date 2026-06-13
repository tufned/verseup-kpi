import { Injectable } from "@nestjs/common";
import { BalanceTransactionReason } from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import type { AppointmentWithDetails } from "../../../common/mappers/appointment.mapper";
import { clearPaymentReminderSentAtForPositiveBalance } from "../../payment-reminder/payment-reminder-balance.util";
import type { BalanceTransactionRecord } from "../repositories/appointment.repository";

@Injectable()
export class AppointmentChargeService {
  async chargeParticipants(
    tx: Prisma.TransactionClient,
    appointment: AppointmentWithDetails,
    reason: BalanceTransactionReason,
    unitsDelta: number
  ): Promise<void> {
    for (const participant of appointment.participants) {
      const clientOfferingId = participant.clientOffering.id;

      const updatedClientOffering = await tx.clientOffering.update({
        where: { id: clientOfferingId },
        data: { balance: { increment: unitsDelta } },
        select: {
          id: true,
          balance: true
        }
      });

      await clearPaymentReminderSentAtForPositiveBalance(
        tx,
        updatedClientOffering.id,
        updatedClientOffering.balance
      );

      await tx.balanceTransaction.create({
        data: {
          clientOfferingId,
          appointmentId: appointment.id,
          paymentTransactionId: null,
          reason,
          unitsDelta
        }
      });
    }
  }

  async revertTransactions(
    tx: Prisma.TransactionClient,
    transactions: BalanceTransactionRecord[]
  ): Promise<void> {
    for (const transaction of transactions) {
      const updatedClientOffering = await tx.clientOffering.update({
        where: { id: transaction.clientOfferingId },
        data: { balance: { increment: -transaction.unitsDelta } },
        select: {
          id: true,
          balance: true
        }
      });

      await clearPaymentReminderSentAtForPositiveBalance(
        tx,
        updatedClientOffering.id,
        updatedClientOffering.balance
      );

      await tx.balanceTransaction.delete({
        where: { id: transaction.id }
      });
    }
  }

  async syncCancellationPolicyCharge(
    tx: Prisma.TransactionClient,
    appointment: AppointmentWithDetails,
    existingTransactions: BalanceTransactionRecord[],
    shouldApply: boolean,
    reason: BalanceTransactionReason
  ): Promise<void> {
    if (shouldApply) {
      if (existingTransactions.length === 0) {
        await this.chargeParticipants(tx, appointment, reason, -1);
      }

      return;
    }

    await this.revertTransactions(tx, existingTransactions);
  }

  async syncCompletionCharge(
    tx: Prisma.TransactionClient,
    existingTransactions: BalanceTransactionRecord[],
    shouldKeep: boolean
  ): Promise<void> {
    if (shouldKeep) {
      return;
    }

    await this.revertTransactions(tx, existingTransactions);
  }
}
