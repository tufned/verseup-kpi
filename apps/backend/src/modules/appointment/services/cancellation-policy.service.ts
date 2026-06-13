import { Injectable } from "@nestjs/common";
import { Prisma } from "generated/prisma/client";
import type { AppointmentWithDetails } from "../../../common/mappers/appointment.mapper";
import {
  isWithinCancellationPolicyWindow,
  resolveShouldApplyCancellationPolicy
} from "../policies/cancellation.policy";
import {
  AppointmentRepository,
  type BalanceTransactionRecord
} from "../repositories/appointment.repository";

export type CancellationPolicyDecision = {
  shouldApply: boolean;
  existingTransactions: BalanceTransactionRecord[];
};

@Injectable()
export class CancellationPolicyService {
  constructor(private readonly repo: AppointmentRepository) {}

  async evaluate(
    tx: Prisma.TransactionClient,
    userId: number,
    appointment: AppointmentWithDetails,
    override: boolean | undefined,
    now: Date
  ): Promise<CancellationPolicyDecision> {
    const cancellationPolicyHours = await this.repo.getUserCancellationPolicyHours(userId, tx);
    const existingTransactions = await this.repo.listCancellationPolicyTransactions(
      appointment.id,
      tx
    );
    const isWithinPolicyWindow = isWithinCancellationPolicyWindow(
      appointment.startsAt,
      cancellationPolicyHours,
      now
    );
    const shouldApply = resolveShouldApplyCancellationPolicy({
      isWithinPolicyWindow,
      hasExistingPolicyCharge: existingTransactions.length > 0,
      override
    });

    return { shouldApply, existingTransactions };
  }
}
