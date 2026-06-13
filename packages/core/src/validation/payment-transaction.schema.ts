import { z } from "zod";
import { Currency } from "../enums/index.js";
import { PaymentProvider, TransactionStatus } from "../enums/index.js";

export const paymentTransactionDtoSchema = z
  .object({
    id: z.number().int().positive(),
    clientOfferingId: z.number().int().positive(),
    provider: z.enum(PaymentProvider),
    externalPaymentId: z.string().nullable(),
    status: z.enum(TransactionStatus),
    unitsCount: z.number().int().positive(),
    amount: z.number().nonnegative(),
    currency: z.enum(Currency),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date()
  })
  .strict();

export type PaymentTransactionDto = z.infer<typeof paymentTransactionDtoSchema>;

export const paymentTransactionCreateDtoSchema = paymentTransactionDtoSchema
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true
  })
  .strict();

export type PaymentTransactionCreateDto = z.infer<typeof paymentTransactionCreateDtoSchema>;
