import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AppointmentStatus, NotificationType } from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import {
  appointmentDetailsInclude,
  type AppointmentWithDetails
} from "../../../common/mappers/appointment.mapper";
import { toPublicTokenSlug } from "../../../common/utils/generate-public-token";
import { PrismaService } from "../../../prisma/prisma.service";
import { EmailService } from "../../email/email.service";
import {
  buildClientAppointmentChangedByTutorEmail,
  buildClientAppointmentReminderEmail,
  buildTutorAppointmentChangedByClientEmail,
  type AppointmentEmailDetails
} from "../../email/templates/appointments/appointment-notification.template";

const ONE_HOUR_MS = 60 * 60 * 1000;

@Injectable()
export class AppointmentNotificationService {
  private readonly logger = new Logger(AppointmentNotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService
  ) {}

  async notifyTutorAboutClientScheduling(
    tx: Prisma.TransactionClient,
    appointment: AppointmentWithDetails,
    clientId: number
  ): Promise<void> {
    await this.notifyTutorAboutClientAction(tx, {
      type: NotificationType.AppointmentScheduledByClient,
      action: "scheduled",
      previousAppointment: appointment,
      currentAppointment: null,
      clientId
    });
  }

  async notifyTutorAboutClientCancellation(
    tx: Prisma.TransactionClient,
    appointment: AppointmentWithDetails,
    clientId: number,
    clientComment: string | null
  ): Promise<void> {
    await this.notifyTutorAboutClientAction(tx, {
      type: NotificationType.AppointmentCancelledByClient,
      action: "cancelled",
      previousAppointment: appointment,
      currentAppointment: null,
      clientId,
      clientComment
    });
  }

  async notifyTutorAboutClientReschedule(
    tx: Prisma.TransactionClient,
    previousAppointment: AppointmentWithDetails,
    currentAppointment: AppointmentWithDetails,
    clientId: number
  ): Promise<void> {
    await this.notifyTutorAboutClientAction(tx, {
      type: NotificationType.AppointmentRescheduledByClient,
      action: "rescheduled",
      previousAppointment,
      currentAppointment,
      clientId,
      clientComment: currentAppointment.clientRescheduleComment ?? null
    });
  }

  async notifyClientsAboutTutorCancellation(appointment: AppointmentWithDetails): Promise<void> {
    try {
      await this.sendClientActionEmails({
        action: "cancelled",
        previousAppointment: appointment,
        currentAppointment: null
      });
    } catch (error) {
      this.logger.error(
        "Failed to send client appointment cancellation email",
        error instanceof Error ? error.stack : String(error)
      );
    }
  }

  async notifyClientsAboutTutorReschedule(
    previousAppointment: AppointmentWithDetails,
    currentAppointment: AppointmentWithDetails
  ): Promise<void> {
    try {
      await this.sendClientActionEmails({
        action: "rescheduled",
        previousAppointment,
        currentAppointment
      });
    } catch (error) {
      this.logger.error(
        "Failed to send client appointment reschedule email",
        error instanceof Error ? error.stack : String(error)
      );
    }
  }

  async sendUpcomingClientReminders(now = new Date()): Promise<number> {
    const windowEndsAt = new Date(now.getTime() + ONE_HOUR_MS);
    const appointments = await this.prisma.appointment.findMany({
      where: {
        status: AppointmentStatus.Scheduled,
        startsAt: {
          gt: now,
          lte: windowEndsAt
        },
        clientReminderSentAt: null,
        participants: {
          some: {
            clientOffering: {
              client: {
                email: { not: null },
                clientIdentityId: { not: null },
                archivedAt: null
              }
            }
          }
        }
      },
      include: appointmentDetailsInclude,
      orderBy: [{ startsAt: "asc" }, { id: "asc" }]
    });
    let sentCount = 0;

    for (const appointment of appointments) {
      const clientsWithLinkedEmail = this.getUniqueParticipantClients(appointment).filter(
        (client) =>
          client.email !== null && client.clientIdentityId !== null && client.archivedAt === null
      );

      const results = await Promise.allSettled(
        clientsWithLinkedEmail.map((client) =>
          this.sendClientReminderEmail(appointment, client, now)
        )
      );
      const hasSentEmail = results.some((result) => result.status === "fulfilled");

      results.forEach((result) => {
        if (result.status === "rejected") {
          this.logger.error(
            "Failed to send appointment reminder email",
            result.reason instanceof Error ? result.reason.stack : String(result.reason)
          );
        }
      });

      if (!hasSentEmail) {
        continue;
      }

      await this.prisma.appointment.updateMany({
        where: {
          id: appointment.id,
          clientReminderSentAt: null
        },
        data: {
          clientReminderSentAt: now
        }
      });

      sentCount += 1;
    }

    return sentCount;
  }

  private async notifyTutorAboutClientAction(
    tx: Prisma.TransactionClient,
    params: {
      type:
        | NotificationType.AppointmentScheduledByClient
        | NotificationType.AppointmentCancelledByClient
        | NotificationType.AppointmentRescheduledByClient;
      action: "scheduled" | "cancelled" | "rescheduled";
      previousAppointment: AppointmentWithDetails;
      currentAppointment: AppointmentWithDetails | null;
      clientId: number;
      clientComment?: string | null;
    }
  ): Promise<void> {
    const client = this.findParticipantClient(params.previousAppointment, params.clientId);

    if (!client) {
      return;
    }

    const targetAppointment = params.currentAppointment ?? params.previousAppointment;
    const staffRecipient = this.resolveStaffRecipient(params.previousAppointment);

    await tx.notification.create({
      data: {
        userId: params.previousAppointment.userId,
        staffId: staffRecipient?.id ?? null,
        type: params.type,
        clientId: client.id,
        appointmentId: targetAppointment.id,
        data: this.buildNotificationData(
          params.previousAppointment,
          params.currentAppointment,
          params.clientComment ?? null
        )
      }
    });

    if (staffRecipient) {
      await this.safeSendStaffEmail({
        action: params.action,
        previousAppointment: params.previousAppointment,
        currentAppointment: params.currentAppointment,
        client,
        staff: staffRecipient
      });
    } else {
      await this.safeSendTutorEmail({
        action: params.action,
        previousAppointment: params.previousAppointment,
        currentAppointment: params.currentAppointment,
        client
      });
    }
  }

  private async sendClientActionEmails(params: {
    action: "cancelled" | "rescheduled";
    previousAppointment: AppointmentWithDetails;
    currentAppointment: AppointmentWithDetails | null;
  }): Promise<void> {
    const results = await Promise.allSettled(
      this.getUniqueParticipantClients(params.previousAppointment).map((client) => {
        if (!client.email || client.clientIdentityId === null || client.archivedAt !== null) {
          return Promise.resolve();
        }

        const targetAppointment = params.currentAppointment ?? params.previousAppointment;
        const email = buildClientAppointmentChangedByTutorEmail({
          action: params.action,
          clientName: client.name,
          tutorName:
            params.previousAppointment.staff?.name ?? params.previousAppointment.user.displayName,
          language: client.language,
          appointment: this.buildEmailDetails(
            params.previousAppointment,
            params.currentAppointment
          ),
          appointmentUrl: this.buildClientAppointmentUrl(client.publicToken, targetAppointment.id),
          timeZone: client.timeZone
        });

        return this.emailService.send({
          to: client.email,
          subject: email.subject,
          html: email.html,
          text: email.text,
          replyTo: params.previousAppointment.user.email
        });
      })
    );

    this.logRejectedEmailResults(results, "Failed to send client appointment update email");
  }

  private async sendClientReminderEmail(
    appointment: AppointmentWithDetails,
    client: ParticipantClient,
    now: Date
  ): Promise<void> {
    if (!client.email || client.clientIdentityId === null || client.archivedAt !== null) {
      return;
    }

    const email = buildClientAppointmentReminderEmail({
      clientName: client.name,
      tutorName: appointment.staff?.name ?? appointment.user.displayName,
      language: client.language,
      appointment: this.buildEmailDetails(appointment, null),
      appointmentUrl: this.buildClientAppointmentUrl(client.publicToken, appointment.id),
      timeZone: client.timeZone,
      now
    });

    await this.emailService.send({
      to: client.email,
      subject: email.subject,
      html: email.html,
      text: email.text,
      replyTo: appointment.user.email
    });
  }

  private async safeSendTutorEmail(params: {
    action: "scheduled" | "cancelled" | "rescheduled";
    previousAppointment: AppointmentWithDetails;
    currentAppointment: AppointmentWithDetails | null;
    client: ParticipantClient;
  }): Promise<void> {
    try {
      const targetAppointment = params.currentAppointment ?? params.previousAppointment;
      const email = buildTutorAppointmentChangedByClientEmail({
        action: params.action,
        tutorName: params.previousAppointment.user.displayName,
        clientName: params.client.name,
        appointment: this.buildEmailDetails(params.previousAppointment, params.currentAppointment),
        appointmentUrl: this.buildTutorAppointmentUrl(targetAppointment.id),
        timeZone: params.previousAppointment.user.timeZone
      });

      await this.emailService.send({
        to: params.previousAppointment.user.email,
        subject: email.subject,
        html: email.html,
        text: email.text,
        replyTo: params.client.email ?? undefined
      });
    } catch (error) {
      this.logger.error(
        "Failed to send tutor appointment notification email",
        error instanceof Error ? error.stack : String(error)
      );
    }
  }

  private async safeSendStaffEmail(params: {
    action: "scheduled" | "cancelled" | "rescheduled";
    previousAppointment: AppointmentWithDetails;
    currentAppointment: AppointmentWithDetails | null;
    client: ParticipantClient;
    staff: StaffRecipient;
  }): Promise<void> {
    if (!params.staff.googleEmail) {
      return;
    }

    try {
      const targetAppointment = params.currentAppointment ?? params.previousAppointment;
      const email = buildTutorAppointmentChangedByClientEmail({
        action: params.action,
        tutorName: params.staff.name,
        clientName: params.client.name,
        appointment: this.buildEmailDetails(params.previousAppointment, params.currentAppointment),
        appointmentUrl: this.buildStaffAppointmentUrl(
          params.staff.publicToken,
          targetAppointment.id
        ),
        timeZone: params.staff.timeZone
      });

      await this.emailService.send({
        to: params.staff.googleEmail,
        subject: email.subject,
        html: email.html,
        text: email.text,
        replyTo: params.client.email ?? undefined
      });
    } catch (error) {
      this.logger.error(
        "Failed to send staff appointment notification email",
        error instanceof Error ? error.stack : String(error)
      );
    }
  }

  private buildNotificationData(
    previousAppointment: AppointmentWithDetails,
    currentAppointment: AppointmentWithDetails | null,
    clientComment: string | null
  ): Prisma.InputJsonObject {
    const targetAppointment = currentAppointment ?? previousAppointment;

    return {
      appointmentId: targetAppointment.id,
      topic: previousAppointment.topic.trim() || previousAppointment.offering.title,
      startsAt: previousAppointment.startsAt.toISOString(),
      endsAt: previousAppointment.endsAt.toISOString(),
      offeringTitle: previousAppointment.offering.title,
      groupTitle: previousAppointment.group?.title ?? null,
      replacementStartsAt: currentAppointment?.startsAt.toISOString() ?? null,
      replacementEndsAt: currentAppointment?.endsAt.toISOString() ?? null,
      clientComment
    };
  }

  private buildEmailDetails(
    previousAppointment: AppointmentWithDetails,
    currentAppointment: AppointmentWithDetails | null
  ): AppointmentEmailDetails {
    return {
      topic: previousAppointment.topic.trim() || previousAppointment.offering.title,
      offeringTitle: previousAppointment.offering.title,
      startsAt: previousAppointment.startsAt,
      endsAt: previousAppointment.endsAt,
      replacementStartsAt: currentAppointment?.startsAt ?? null,
      replacementEndsAt: currentAppointment?.endsAt ?? null
    };
  }

  private findParticipantClient(
    appointment: AppointmentWithDetails,
    clientId: number
  ): ParticipantClient | null {
    return (
      this.getUniqueParticipantClients(appointment).find((client) => client.id === clientId) ?? null
    );
  }

  private getUniqueParticipantClients(appointment: AppointmentWithDetails): ParticipantClient[] {
    const clients = new Map<number, ParticipantClient>();

    for (const participant of appointment.participants) {
      const client = participant.clientOffering.client;
      clients.set(client.id, {
        id: client.id,
        name: client.name,
        email: client.email,
        clientIdentityId: client.clientIdentityId,
        archivedAt: client.archivedAt,
        language: client.language,
        timeZone: client.timeZone,
        publicToken: client.publicToken
      });
    }

    return [...clients.values()];
  }

  private resolveStaffRecipient(appointment: AppointmentWithDetails): StaffRecipient | null {
    if (!appointment.staff) {
      return null;
    }

    return {
      id: appointment.staff.id,
      name: appointment.staff.name,
      googleEmail: appointment.staff.googleEmail,
      timeZone: appointment.staff.timeZone,
      publicToken: appointment.staff.publicToken
    };
  }

  private buildTutorAppointmentUrl(appointmentId: number): string {
    const url = new URL("/appointments", this.getFrontendUrl());
    url.searchParams.set("appointment", String(appointmentId));

    return url.toString();
  }

  private buildStaffAppointmentUrl(publicToken: string, appointmentId: number): string {
    const staffToken = toPublicTokenSlug(publicToken);
    const url = new URL(`/s/${encodeURIComponent(staffToken)}`, this.getFrontendUrl());
    url.searchParams.set("appointment", String(appointmentId));

    return url.toString();
  }

  private buildClientAppointmentUrl(publicToken: string, appointmentId: number): string {
    const url = new URL(`/c/${encodeURIComponent(publicToken)}`, this.getFrontendUrl());
    url.searchParams.set("appointment", String(appointmentId));

    return url.toString();
  }

  private getFrontendUrl(): string {
    const frontendUrl = this.configService.get<string>("frontendUrl");

    if (!frontendUrl) {
      throw new Error("FRONTEND_URL is not configured");
    }

    return frontendUrl;
  }

  private logRejectedEmailResults(results: PromiseSettledResult<unknown>[], message: string): void {
    for (const result of results) {
      if (result.status === "rejected") {
        this.logger.error(
          message,
          result.reason instanceof Error ? result.reason.stack : String(result.reason)
        );
      }
    }
  }
}

type ParticipantClient = {
  id: number;
  name: string;
  email: string | null;
  clientIdentityId: number | null;
  archivedAt: Date | null;
  language: string;
  timeZone: string;
  publicToken: string;
};

type StaffRecipient = {
  id: number;
  name: string;
  googleEmail: string | null;
  timeZone: string;
  publicToken: string;
};
