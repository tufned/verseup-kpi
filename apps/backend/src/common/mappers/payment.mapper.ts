import {
  PaymentProvider,
  NotificationType,
  OfferingBillingMode,
  TransactionStatus,
  paymentInboxItemDtoSchema,
  paymentTransactionDtoSchema,
  type PaymentInboxItemDto,
  type PaymentTransactionDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";

export const paymentTransactionInclude = {
  clientOffering: {
    include: {
      client: {
        select: {
          id: true,
          name: true,
          avatar: true
        }
      },
      offering: {
        select: {
          id: true,
          userId: true,
          title: true,
          type: true,
          billingMode: true
        }
      }
    }
  }
} satisfies Prisma.PaymentTransactionInclude;

export type PaymentTransactionWithDetails = Prisma.PaymentTransactionGetPayload<{
  include: typeof paymentTransactionInclude;
}>;

type PaymentTransactionCore = Pick<
  PaymentTransactionWithDetails,
  | "id"
  | "clientOfferingId"
  | "provider"
  | "externalPaymentId"
  | "status"
  | "unitsCount"
  | "amount"
  | "currency"
  | "createdAt"
  | "updatedAt"
>;

export function toPaymentTransactionDto(
  paymentTransaction: PaymentTransactionCore
): PaymentTransactionDto {
  return paymentTransactionDtoSchema.parse({
    id: paymentTransaction.id,
    clientOfferingId: paymentTransaction.clientOfferingId,
    provider: paymentTransaction.provider as PaymentProvider,
    externalPaymentId: paymentTransaction.externalPaymentId,
    status: paymentTransaction.status as TransactionStatus,
    unitsCount: paymentTransaction.unitsCount,
    amount: Number(paymentTransaction.amount),
    currency: paymentTransaction.currency,
    createdAt: paymentTransaction.createdAt,
    updatedAt: paymentTransaction.updatedAt
  });
}

export function toPaymentInboxItemDto(
  notification: {
    id: number;
    isRead: boolean;
    readAt: Date | null;
    createdAt: Date;
  },
  paymentTransaction: PaymentTransactionWithDetails
): PaymentInboxItemDto {
  return paymentInboxItemDtoSchema.parse({
    type: NotificationType.PaymentConfirmationRequested,
    notificationId: notification.id,
    isRead: notification.isRead,
    readAt: notification.readAt,
    paymentTransactionId: paymentTransaction.id,
    status: paymentTransaction.status as TransactionStatus,
    client: {
      id: paymentTransaction.clientOffering.client.id,
      name: paymentTransaction.clientOffering.client.name,
      avatar: paymentTransaction.clientOffering.client.avatar
    },
    offering: {
      id: paymentTransaction.clientOffering.offering.id,
      title: paymentTransaction.clientOffering.offering.title,
      billingMode: paymentTransaction.clientOffering.offering.billingMode as OfferingBillingMode
    },
    unitsCount: paymentTransaction.unitsCount,
    amount: Number(paymentTransaction.amount),
    currency: paymentTransaction.currency,
    provider: paymentTransaction.provider as PaymentProvider,
    createdAt: notification.createdAt
  });
}
