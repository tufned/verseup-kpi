import { NotificationType, type InboxItemDto, type PaymentTransactionDto } from "@verseup/core";
import { create } from "zustand";
import {
  approvePaymentRequest,
  declinePaymentRequest,
  fetchPaymentInbox,
  markNotificationRead
} from "../service/payment.service";

interface PaymentInboxStoreState {
  items: InboxItemDto[];
  isLoading: boolean;
  loadInbox: () => Promise<void>;
  approve: (paymentTransactionId: number) => Promise<void>;
  decline: (paymentTransactionId: number) => Promise<void>;
  markRead: (notificationId: number) => Promise<void>;
  markReadMany: (notificationIds: number[]) => Promise<void>;
}

function markItemRead(item: InboxItemDto, readAt = new Date()): InboxItemDto {
  return {
    ...item,
    isRead: true,
    readAt
  };
}

function updatePaymentItem(
  item: InboxItemDto,
  paymentTransaction: PaymentTransactionDto
): InboxItemDto {
  if (
    item.type !== NotificationType.PaymentConfirmationRequested ||
    item.paymentTransactionId !== paymentTransaction.id
  ) {
    return item;
  }

  return markItemRead({
    ...item,
    status: paymentTransaction.status
  });
}

export const usePaymentInboxStore = create<PaymentInboxStoreState>((set) => ({
  items: [],
  isLoading: false,

  loadInbox: async () => {
    set({ isLoading: true });

    try {
      const items = await fetchPaymentInbox();
      set({ items });
    } finally {
      set({ isLoading: false });
    }
  },

  approve: async (paymentTransactionId) => {
    const paymentTransaction = await approvePaymentRequest(paymentTransactionId);
    set((state) => ({
      items: state.items.map((item) => updatePaymentItem(item, paymentTransaction))
    }));
  },

  decline: async (paymentTransactionId) => {
    const paymentTransaction = await declinePaymentRequest(paymentTransactionId);
    set((state) => ({
      items: state.items.map((item) => updatePaymentItem(item, paymentTransaction))
    }));
  },

  markRead: async (notificationId) => {
    await markNotificationRead(notificationId);
    set((state) => ({
      items: state.items.map((item) =>
        item.notificationId === notificationId ? markItemRead(item) : item
      )
    }));
  },

  markReadMany: async (notificationIds) => {
    await Promise.all(
      notificationIds.map((notificationId) => markNotificationRead(notificationId))
    );
    const notificationIdSet = new Set(notificationIds);

    set((state) => ({
      items: state.items.map((item) =>
        notificationIdSet.has(item.notificationId) ? markItemRead(item) : item
      )
    }));
  }
}));
