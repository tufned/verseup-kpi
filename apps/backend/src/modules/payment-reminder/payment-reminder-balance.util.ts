import type { Prisma } from "generated/prisma/client";

type PaymentReminderBalanceClient = Pick<Prisma.TransactionClient, "clientOffering">;

export async function clearPaymentReminderSentAtForPositiveBalance(
  tx: PaymentReminderBalanceClient,
  clientOfferingId: number,
  balance: number
): Promise<void> {
  const hasRenewedBalance = balance > 0;

  if (!hasRenewedBalance) {
    return;
  }

  await tx.clientOffering.updateMany({
    where: {
      id: clientOfferingId,
      paymentReminderSentAt: { not: null }
    },
    data: {
      paymentReminderSentAt: null
    }
  });
}
