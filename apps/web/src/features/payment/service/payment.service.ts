import {
  inboxItemDtoSchema,
  paymentConfirmationRequestDtoSchema,
  paymentTransactionDtoSchema,
  type InboxItemDto,
  type PaymentTransactionDto
} from "@verseup/core";
import paymentApi from "../api/payment.api";

export async function fetchPaymentInbox(): Promise<InboxItemDto[]> {
  const response = await paymentApi.getInbox();
  return response.map((item) => inboxItemDtoSchema.parse(item));
}

export async function submitPublicPaymentConfirmation(
  clientToken: string,
  offeringId: number,
  unitsCount: number
) {
  const requestData = paymentConfirmationRequestDtoSchema.parse({ unitsCount });
  const response = await paymentApi.submitPublicConfirmation(clientToken, offeringId, requestData);

  return paymentTransactionDtoSchema.parse(response);
}

export async function approvePaymentRequest(
  paymentTransactionId: number
): Promise<PaymentTransactionDto> {
  const response = await paymentApi.approve(paymentTransactionId);
  return paymentTransactionDtoSchema.parse(response);
}

export async function declinePaymentRequest(
  paymentTransactionId: number
): Promise<PaymentTransactionDto> {
  const response = await paymentApi.decline(paymentTransactionId);
  return paymentTransactionDtoSchema.parse(response);
}

export async function markNotificationRead(notificationId: number): Promise<void> {
  await paymentApi.markNotificationRead(notificationId);
}
