import type {
  InboxItemDto,
  PaymentConfirmationRequestDto,
  PaymentTransactionDto
} from "@verseup/core";
import apiClient from "~/shared/lib/api-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";

const routes = API_ROUTES.payment;

const paymentApi = {
  async getInbox(): Promise<InboxItemDto[]> {
    return apiClient.get<InboxItemDto[]>(API_ROUTES.notification.inbox);
  },

  async markNotificationRead(notificationId: number): Promise<void> {
    return apiClient.post<void>(API_ROUTES.notification.markRead(notificationId), {});
  },

  async submitPublicConfirmation(
    clientToken: string,
    offeringId: number,
    data: PaymentConfirmationRequestDto
  ): Promise<PaymentTransactionDto> {
    return apiClient.post<PaymentTransactionDto>(
      routes.publicConfirm(clientToken, offeringId),
      data,
      {
        skipAuth: true,
        skipAuthRetry: true
      }
    );
  },

  async approve(paymentTransactionId: number): Promise<PaymentTransactionDto> {
    return apiClient.post<PaymentTransactionDto>(routes.approve(paymentTransactionId));
  },

  async decline(paymentTransactionId: number): Promise<PaymentTransactionDto> {
    return apiClient.post<PaymentTransactionDto>(routes.decline(paymentTransactionId));
  }
};

export default paymentApi;
