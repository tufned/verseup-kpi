import { z } from "zod";
import { Currency } from "../enums/index.js";
import { NotificationType, OfferingBillingMode, PaymentProvider } from "../enums/index.js";
import { TransactionStatus } from "../enums/transaction-status.enum.js";

export const paymentConfirmationRequestDtoSchema = z
  .object({
    unitsCount: z.number().int().positive()
  })
  .strict();

export type PaymentConfirmationRequestDto = z.infer<typeof paymentConfirmationRequestDtoSchema>;

export const paymentInboxClientDtoSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string().min(1).max(255),
    avatar: z.string().min(1).nullable()
  })
  .strict();

export type PaymentInboxClientDto = z.infer<typeof paymentInboxClientDtoSchema>;

export const paymentInboxOfferingDtoSchema = z
  .object({
    id: z.number().int().positive(),
    title: z.string().min(1).max(255),
    billingMode: z.enum(OfferingBillingMode)
  })
  .strict();

export type PaymentInboxOfferingDto = z.infer<typeof paymentInboxOfferingDtoSchema>;

export const paymentInboxItemDtoSchema = z
  .object({
    type: z.literal(NotificationType.PaymentConfirmationRequested),
    notificationId: z.number().int().positive(),
    isRead: z.boolean(),
    readAt: z.coerce.date().nullable(),
    paymentTransactionId: z.number().int().positive(),
    status: z.enum(TransactionStatus),
    client: paymentInboxClientDtoSchema,
    offering: paymentInboxOfferingDtoSchema,
    unitsCount: z.number().int().positive(),
    amount: z.number().nonnegative(),
    currency: z.enum(Currency),
    provider: z.enum(PaymentProvider),
    createdAt: z.coerce.date()
  })
  .strict();

export type PaymentInboxItemDto = z.infer<typeof paymentInboxItemDtoSchema>;
