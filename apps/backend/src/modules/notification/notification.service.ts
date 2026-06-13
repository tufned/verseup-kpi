import { Injectable } from "@nestjs/common";
import { NotificationType, type InboxItemDto } from "@verseup/core";
import {
  toAppointmentInboxItemDto,
  toClientJoinedInboxItemDto
} from "../../common/mappers/notification.mapper";
import {
  paymentTransactionInclude,
  toPaymentInboxItemDto
} from "../../common/mappers/payment.mapper";
import { PrismaService } from "../../prisma/prisma.service";

const APPOINTMENT_INBOX_TYPES = [
  NotificationType.AppointmentScheduledByClient,
  NotificationType.AppointmentCancelledByClient,
  NotificationType.AppointmentRescheduledByClient
];

const CLIENT_INBOX_TYPES = [NotificationType.ClientJoinedFromPublicProfile];

@Injectable()
export class NotificationService {
  constructor(private readonly prisma: PrismaService) {}

  async getInbox(userId: number): Promise<InboxItemDto[]> {
    return this.getInboxForScope({ userId, staffId: null, includeClientRequests: true });
  }

  async getStaffInbox(userId: number, staffId: number): Promise<InboxItemDto[]> {
    return this.getInboxForScope({ userId, staffId, includeClientRequests: false });
  }

  async markRead(userId: number, notificationId: number): Promise<void> {
    await this.markReadForScope({ userId, staffId: null, notificationId });
  }

  async markStaffRead(userId: number, staffId: number, notificationId: number): Promise<void> {
    await this.markReadForScope({ userId, staffId, notificationId });
  }

  private async getInboxForScope(params: {
    userId: number;
    staffId: number | null;
    includeClientRequests: boolean;
  }): Promise<InboxItemDto[]> {
    const inboxTypes = params.includeClientRequests
      ? [
          { type: NotificationType.PaymentConfirmationRequested },
          { type: { in: APPOINTMENT_INBOX_TYPES } },
          { type: { in: CLIENT_INBOX_TYPES } }
        ]
      : [{ type: { in: APPOINTMENT_INBOX_TYPES } }];
    const notifications = await this.prisma.notification.findMany({
      where: {
        userId: params.userId,
        staffId: params.staffId,
        OR: inboxTypes
      },
      orderBy: {
        createdAt: "desc"
      },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        },
        paymentTransaction: {
          include: paymentTransactionInclude
        }
      }
    });

    const inboxItems: InboxItemDto[] = [];

    for (const notification of notifications) {
      if (
        notification.type === NotificationType.PaymentConfirmationRequested &&
        notification.paymentTransaction
      ) {
        inboxItems.push(toPaymentInboxItemDto(notification, notification.paymentTransaction));
        continue;
      }

      const clientItem = toClientJoinedInboxItemDto(notification);

      if (clientItem) {
        inboxItems.push(clientItem);
        continue;
      }

      const appointmentItem = toAppointmentInboxItemDto(notification);

      if (appointmentItem) {
        inboxItems.push(appointmentItem);
      }
    }

    return inboxItems;
  }

  private async markReadForScope(params: {
    userId: number;
    staffId: number | null;
    notificationId: number;
  }): Promise<void> {
    await this.prisma.notification.updateMany({
      where: {
        id: params.notificationId,
        userId: params.userId,
        staffId: params.staffId,
        isRead: false
      },
      data: {
        isRead: true,
        readAt: new Date()
      }
    });
  }
}
