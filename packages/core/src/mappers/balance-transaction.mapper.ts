import { BalanceTransactionReason } from "../enums/index.js";
import type {
  BalanceTransactionCreateDto,
  BalanceTransactionDto,
  ClientBalanceHistoryItemDto
} from "../validation/balance-transaction.schema.js";

type BalanceTransactionSource = Omit<BalanceTransactionDto, "reason"> & {
  reason: BalanceTransactionReason | `${BalanceTransactionReason}`;
};

type BalanceTransactionCreateSource = Omit<BalanceTransactionCreateDto, "reason"> & {
  reason: BalanceTransactionReason | `${BalanceTransactionReason}`;
};

type ClientBalanceHistoryItemSource = Omit<ClientBalanceHistoryItemDto, "reason"> & {
  reason: BalanceTransactionReason | `${BalanceTransactionReason}`;
};

function toBalanceTransactionReason(
  reason: BalanceTransactionReason | `${BalanceTransactionReason}`
): BalanceTransactionReason {
  switch (reason) {
    case BalanceTransactionReason.PaymentCredit:
      return BalanceTransactionReason.PaymentCredit;
    case BalanceTransactionReason.AppointmentCompleted:
      return BalanceTransactionReason.AppointmentCompleted;
    case BalanceTransactionReason.LateCancellation:
      return BalanceTransactionReason.LateCancellation;
    case BalanceTransactionReason.LateReschedule:
      return BalanceTransactionReason.LateReschedule;
    case BalanceTransactionReason.SubscriptionDayElapsed:
      return BalanceTransactionReason.SubscriptionDayElapsed;
    default:
      return BalanceTransactionReason.ManualAdjustment;
  }
}

const balanceTransactionMapper = {
  toDTO(data: BalanceTransactionSource): BalanceTransactionDto {
    return {
      id: data.id,
      clientOfferingId: data.clientOfferingId,
      appointmentId: data.appointmentId,
      paymentTransactionId: data.paymentTransactionId,
      reason: toBalanceTransactionReason(data.reason),
      unitsDelta: data.unitsDelta,
      createdAt: data.createdAt
    };
  },

  toCreateDTO(data: BalanceTransactionCreateSource): BalanceTransactionCreateDto {
    return {
      clientOfferingId: data.clientOfferingId,
      appointmentId: data.appointmentId,
      paymentTransactionId: data.paymentTransactionId,
      reason: toBalanceTransactionReason(data.reason),
      unitsDelta: data.unitsDelta
    };
  },

  toClientHistoryItemDTO(data: ClientBalanceHistoryItemSource): ClientBalanceHistoryItemDto {
    return {
      id: data.id,
      clientOfferingId: data.clientOfferingId,
      offeringId: data.offeringId,
      offeringTitle: data.offeringTitle,
      offeringBillingMode: data.offeringBillingMode,
      appointmentId: data.appointmentId,
      paymentTransactionId: data.paymentTransactionId,
      paymentAmount: data.paymentAmount,
      paymentCurrency: data.paymentCurrency,
      reason: toBalanceTransactionReason(data.reason),
      unitsDelta: data.unitsDelta,
      createdAt: data.createdAt
    };
  }
};

export default balanceTransactionMapper;
