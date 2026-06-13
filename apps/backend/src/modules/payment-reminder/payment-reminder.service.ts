import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { SchedulerRegistry } from "@nestjs/schedule";
import { OfferingBillingMode, TransactionStatus } from "@verseup/core";
import { CronJob } from "cron";
import { EmailService } from "../email/email.service";
import { PrismaService } from "../../prisma/prisma.service";
import {
  PAYMENT_REMINDER_CRON_NAME,
  PAYMENT_REMINDER_DEFAULT_CRON,
  PAYMENT_REMINDER_DEFAULT_TIME_ZONE
} from "./payment-reminder.constants";
import { buildPaymentReminderEmail } from "../email/templates/reminders/payment-reminder.template";
import {
  groupPaymentReminderCandidates,
  type PaymentReminderCandidate
} from "./payment-reminder.utils";

@Injectable()
export class PaymentReminderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PaymentReminderService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry
  ) {}

  onModuleInit(): void {
    const cronTime =
      this.configService.get<string>("paymentReminderCron") ?? PAYMENT_REMINDER_DEFAULT_CRON;
    const timeZone =
      this.configService.get<string>("paymentReminderTimeZone") ??
      PAYMENT_REMINDER_DEFAULT_TIME_ZONE;

    if (this.schedulerRegistry.doesExist("cron", PAYMENT_REMINDER_CRON_NAME)) {
      this.schedulerRegistry.deleteCronJob(PAYMENT_REMINDER_CRON_NAME);
    }

    const job = CronJob.from({
      cronTime,
      timeZone,
      waitForCompletion: true,
      onTick: () => {
        void this.handleCron();
      },
      errorHandler: (error) => {
        this.logger.error(
          "Payment reminder cron failed",
          error instanceof Error ? error.stack : String(error)
        );
      }
    });

    this.schedulerRegistry.addCronJob(PAYMENT_REMINDER_CRON_NAME, job);
    job.start();

    this.logger.log(`Scheduled payment reminders with "${cronTime}" (${timeZone})`);
  }

  onModuleDestroy(): void {
    if (this.schedulerRegistry.doesExist("cron", PAYMENT_REMINDER_CRON_NAME)) {
      this.schedulerRegistry.deleteCronJob(PAYMENT_REMINDER_CRON_NAME);
    }
  }

  async handleCron(): Promise<void> {
    if (!this.configService.get<boolean>("paymentRemindersEnabled")) {
      return;
    }

    try {
      const sentCount = await this.sendDueReminders();

      if (sentCount > 0) {
        this.logger.log(`Sent ${sentCount} payment reminder email(s)`);
      }
    } catch (error) {
      this.logger.error(
        "Payment reminder cron failed",
        error instanceof Error ? error.stack : String(error)
      );
    }
  }

  async sendDueReminders(now = new Date()): Promise<number> {
    const frontendUrl = this.configService.get<string>("frontendUrl");

    if (!frontendUrl) {
      throw new Error("FRONTEND_URL is not configured");
    }

    const candidates = await this.findCandidates();
    const groups = groupPaymentReminderCandidates(candidates, frontendUrl);
    let sentCount = 0;

    for (const group of groups) {
      const email = buildPaymentReminderEmail(group);

      await this.emailService.send({
        to: group.clientEmail,
        subject: email.subject,
        html: email.html,
        text: email.text,
        replyTo: group.tutorEmail
      });

      await this.prisma.clientOffering.updateMany({
        where: {
          id: {
            in: group.items.map((item) => item.clientOfferingId)
          },
          paymentReminderSentAt: null
        },
        data: {
          paymentReminderSentAt: now
        }
      });

      sentCount += 1;
    }

    return sentCount;
  }

  private async findCandidates(): Promise<PaymentReminderCandidate[]> {
    return this.prisma.clientOffering.findMany({
      where: {
        isActive: true,
        OR: [
          {
            offering: { billingMode: OfferingBillingMode.Package },
            balance: { lte: 0 }
          },
          {
            offering: { billingMode: OfferingBillingMode.Subscription },
            balance: { lte: 3 }
          }
        ],
        paymentReminderSentAt: null,
        client: {
          email: { not: null },
          clientIdentityId: { not: null },
          archivedAt: null
        },
        offering: {
          isActive: true,
          deletedAt: null
        },
        paymentTransactions: {
          none: {
            status: TransactionStatus.Pending
          }
        }
      },
      select: {
        id: true,
        balance: true,
        isActive: true,
        paymentReminderSentAt: true,
        customPaymentInstructions: true,
        staff: {
          select: {
            name: true
          }
        },
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            clientIdentityId: true,
            language: true,
            publicToken: true
          }
        },
        offering: {
          select: {
            id: true,
            title: true,
            billingMode: true,
            isActive: true,
            deletedAt: true,
            user: {
              select: {
                email: true,
                displayName: true,
                publicSlug: true,
                paymentInstructions: true
              }
            }
          }
        },
        paymentTransactions: {
          where: {
            status: TransactionStatus.Pending
          },
          select: {
            id: true,
            status: true
          },
          take: 1
        }
      }
    });
  }
}
