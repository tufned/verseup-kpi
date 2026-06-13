import { z } from "zod";
import { NotificationType } from "../enums/index.js";
import { paymentInboxClientDtoSchema, paymentInboxItemDtoSchema } from "./payment.schema.js";

export const notificationDtoSchema = z
  .object({
    id: z.number().int().positive(),
    userId: z.number().int().positive(),
    staffId: z.number().int().positive().nullable(),
    type: z.enum(NotificationType),
    isRead: z.boolean(),
    readAt: z.coerce.date().nullable(),
    clientId: z.number().int().positive().nullable(),
    appointmentId: z.number().int().positive().nullable(),
    balanceTransactionId: z.number().int().positive().nullable(),
    paymentTransactionId: z.number().int().positive().nullable(),
    data: z.unknown(),
    createdAt: z.coerce.date()
  })
  .strict();

export type NotificationDto = z.infer<typeof notificationDtoSchema>;

export const appointmentInboxNotificationTypeSchema = z.enum([
  NotificationType.AppointmentScheduledByClient,
  NotificationType.AppointmentCancelledByClient,
  NotificationType.AppointmentRescheduledByClient
]);

export const clientJoinedInboxContactDtoSchema = z
  .object({
    email: z.email().nullable(),
    telegram: z.string().min(1).max(64).nullable(),
    instagram: z.string().min(1).max(64).nullable(),
    whatsapp: z.string().min(1).max(64).nullable()
  })
  .strict();

export type ClientJoinedInboxContactDto = z.infer<typeof clientJoinedInboxContactDtoSchema>;

export const clientJoinedInboxItemDtoSchema = z
  .object({
    type: z.literal(NotificationType.ClientJoinedFromPublicProfile),
    notificationId: z.number().int().positive(),
    isRead: z.boolean(),
    readAt: z.coerce.date().nullable(),
    client: paymentInboxClientDtoSchema,
    offering: z
      .object({
        id: z.number().int().positive(),
        title: z.string().min(1).max(255)
      })
      .strict()
      .nullable(),
    contacts: clientJoinedInboxContactDtoSchema,
    message: z.string().max(10_000).nullable(),
    createdAt: z.coerce.date()
  })
  .strict();

export type ClientJoinedInboxItemDto = z.infer<typeof clientJoinedInboxItemDtoSchema>;

export const appointmentInboxAppointmentDtoSchema = z
  .object({
    id: z.number().int().positive(),
    topic: z.string().max(255),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    offeringTitle: z.string().min(1).max(255),
    groupTitle: z.string().min(1).max(255).nullable(),
    replacementStartsAt: z.coerce.date().nullable(),
    replacementEndsAt: z.coerce.date().nullable(),
    clientComment: z.string().max(10_000).nullable()
  })
  .strict();

export type AppointmentInboxAppointmentDto = z.infer<typeof appointmentInboxAppointmentDtoSchema>;

export const appointmentInboxItemDtoSchema = z
  .object({
    type: appointmentInboxNotificationTypeSchema,
    notificationId: z.number().int().positive(),
    isRead: z.boolean(),
    readAt: z.coerce.date().nullable(),
    client: paymentInboxClientDtoSchema,
    appointment: appointmentInboxAppointmentDtoSchema,
    createdAt: z.coerce.date()
  })
  .strict();

export type AppointmentInboxItemDto = z.infer<typeof appointmentInboxItemDtoSchema>;

export const inboxItemDtoSchema = z.discriminatedUnion("type", [
  paymentInboxItemDtoSchema,
  clientJoinedInboxItemDtoSchema,
  appointmentInboxItemDtoSchema
]);

export type InboxItemDto = z.infer<typeof inboxItemDtoSchema>;
