import { z } from "zod";
import { BalanceTransactionReason, Currency, OfferingBillingMode } from "../enums/index.js";

export const balanceTransactionDtoSchema = z
  .object({
    id: z.number().int().positive(),
    clientOfferingId: z.number().int().positive(),
    appointmentId: z.number().int().positive().nullable(),
    paymentTransactionId: z.number().int().positive().nullable(),
    reason: z.enum(BalanceTransactionReason),
    unitsDelta: z.number().int(),
    createdAt: z.coerce.date()
  })
  .strict();

export type BalanceTransactionDto = z.infer<typeof balanceTransactionDtoSchema>;

export const clientBalanceHistoryItemDtoSchema = z
  .object({
    id: z.number().int().positive(),
    clientOfferingId: z.number().int().positive(),
    offeringId: z.number().int().positive(),
    offeringTitle: z.string().min(1).max(255),
    offeringBillingMode: z.enum(OfferingBillingMode),
    appointmentId: z.number().int().positive().nullable(),
    paymentTransactionId: z.number().int().positive().nullable(),
    paymentAmount: z.number().nonnegative().nullable(),
    paymentCurrency: z.enum(Currency).nullable(),
    reason: z.enum(BalanceTransactionReason),
    unitsDelta: z.number().int(),
    createdAt: z.coerce.date()
  })
  .strict();

export type ClientBalanceHistoryItemDto = z.infer<typeof clientBalanceHistoryItemDtoSchema>;

export const balanceTransactionCreateDtoSchema = balanceTransactionDtoSchema
  .omit({
    id: true,
    createdAt: true
  })
  .strict();

export type BalanceTransactionCreateDto = z.infer<typeof balanceTransactionCreateDtoSchema>;
