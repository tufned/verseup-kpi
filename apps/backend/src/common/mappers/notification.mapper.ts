import {
  NotificationType,
  appointmentInboxItemDtoSchema,
  clientJoinedInboxItemDtoSchema,
  type ClientJoinedInboxItemDto,
  type AppointmentInboxItemDto
} from "@verseup/core";
import { z } from "zod";

const appointmentInboxDataSchema = z
  .object({
    appointmentId: z.number().int().positive(),
    topic: z.string().max(255),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    offeringTitle: z.string().min(1).max(255),
    groupTitle: z.string().min(1).max(255).nullable(),
    replacementStartsAt: z.coerce.date().nullable(),
    replacementEndsAt: z.coerce.date().nullable(),
    clientComment: z.string().max(10_000).nullable().optional()
  })
  .strict();

const clientJoinedInboxDataSchema = z
  .object({
    offeringId: z.number().int().positive().nullable(),
    offeringTitle: z.string().min(1).max(255).nullable(),
    contacts: z
      .object({
        email: z.email().nullable(),
        telegram: z.string().min(1).max(64).nullable(),
        instagram: z.string().min(1).max(64).nullable(),
        whatsapp: z.string().min(1).max(64).nullable(),
        links: z.array(z.url().max(2048)).optional()
      })
      .strict(),
    message: z.string().max(10_000).nullable()
  })
  .strict()
  .superRefine((value, context) => {
    if ((value.offeringId === null) !== (value.offeringTitle === null)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["offeringId"],
        message: "Offering reference must be complete"
      });
    }
  });

interface NotificationClient {
  id: number;
  name: string;
  avatar: string | null;
}

export function toClientJoinedInboxItemDto(notification: {
  id: number;
  type: string;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
  data: unknown;
  client: NotificationClient | null;
}): ClientJoinedInboxItemDto | null {
  if (notification.type !== NotificationType.ClientJoinedFromPublicProfile) {
    return null;
  }

  if (!notification.client) {
    return null;
  }

  const data = clientJoinedInboxDataSchema.safeParse(notification.data);

  if (!data.success) {
    return null;
  }

  const contacts = {
    email: data.data.contacts.email,
    telegram: data.data.contacts.telegram,
    instagram: data.data.contacts.instagram,
    whatsapp: data.data.contacts.whatsapp
  };

  return clientJoinedInboxItemDtoSchema.parse({
    type: notification.type,
    notificationId: notification.id,
    isRead: notification.isRead,
    readAt: notification.readAt,
    client: notification.client,
    offering:
      data.data.offeringId === null || data.data.offeringTitle === null
        ? null
        : {
            id: data.data.offeringId,
            title: data.data.offeringTitle
          },
    contacts,
    message: data.data.message,
    createdAt: notification.createdAt
  });
}

export function toAppointmentInboxItemDto(notification: {
  id: number;
  type: string;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
  data: unknown;
  client: NotificationClient | null;
}): AppointmentInboxItemDto | null {
  if (
    notification.type !== NotificationType.AppointmentScheduledByClient &&
    notification.type !== NotificationType.AppointmentCancelledByClient &&
    notification.type !== NotificationType.AppointmentRescheduledByClient
  ) {
    return null;
  }

  if (!notification.client) {
    return null;
  }

  const data = appointmentInboxDataSchema.safeParse(notification.data);

  if (!data.success) {
    return null;
  }

  const { appointmentId, clientComment, ...appointment } = data.data;

  return appointmentInboxItemDtoSchema.parse({
    type: notification.type,
    notificationId: notification.id,
    isRead: notification.isRead,
    readAt: notification.readAt,
    client: {
      id: notification.client.id,
      name: notification.client.name,
      avatar: notification.client.avatar
    },
    appointment: {
      id: appointmentId,
      ...appointment,
      clientComment: clientComment ?? null
    },
    createdAt: notification.createdAt
  });
}
