import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { SchedulerRegistry } from "@nestjs/schedule";
import { BalanceTransactionReason, OfferingBillingMode } from "@verseup/core";
import { CronJob } from "cron";
import { PrismaService } from "../../prisma/prisma.service";
import {
  SUBSCRIPTION_BALANCE_CRON_NAME,
  SUBSCRIPTION_BALANCE_DEFAULT_CRON
} from "./subscription-balance.constants";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class SubscriptionBalanceService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SubscriptionBalanceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry
  ) {}

  onModuleInit(): void {
    const cronTime =
      this.configService.get<string>("subscriptionBalanceCron") ??
      SUBSCRIPTION_BALANCE_DEFAULT_CRON;
    const timeZone = this.configService.get<string>("paymentReminderTimeZone") ?? "Europe/Kyiv";

    if (this.schedulerRegistry.doesExist("cron", SUBSCRIPTION_BALANCE_CRON_NAME)) {
      this.schedulerRegistry.deleteCronJob(SUBSCRIPTION_BALANCE_CRON_NAME);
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
          "Subscription balance cron failed",
          error instanceof Error ? error.stack : String(error)
        );
      }
    });

    this.schedulerRegistry.addCronJob(SUBSCRIPTION_BALANCE_CRON_NAME, job);
    job.start();

    this.logger.log(`Scheduled subscription balances with "${cronTime}" (${timeZone})`);
  }

  onModuleDestroy(): void {
    if (this.schedulerRegistry.doesExist("cron", SUBSCRIPTION_BALANCE_CRON_NAME)) {
      this.schedulerRegistry.deleteCronJob(SUBSCRIPTION_BALANCE_CRON_NAME);
    }
  }

  async handleCron(): Promise<void> {
    try {
      const debitedCount = await this.debitDueDays();

      if (debitedCount > 0) {
        this.logger.log(`Debited ${debitedCount} subscription day(s)`);
      }
    } catch (error) {
      this.logger.error(
        "Subscription balance cron failed",
        error instanceof Error ? error.stack : String(error)
      );
    }
  }

  async debitDueDays(now = new Date()): Promise<number> {
    const timeZone = this.configService.get<string>("paymentReminderTimeZone") ?? "Europe/Kyiv";
    const todayIndex = getLocalDayIndex(now, timeZone);
    const candidates = await this.prisma.clientOffering.findMany({
      where: {
        isActive: true,
        balance: { gt: 0 },
        offering: {
          billingMode: OfferingBillingMode.Subscription,
          isActive: true,
          deletedAt: null
        }
      },
      select: {
        id: true,
        balance: true,
        subscriptionLastDebitedAt: true
      }
    });
    let debitedCount = 0;

    for (const candidate of candidates) {
      const lastDebitedAt = candidate.subscriptionLastDebitedAt;

      if (lastDebitedAt === null) {
        await this.prisma.clientOffering.updateMany({
          where: { id: candidate.id, subscriptionLastDebitedAt: null },
          data: { subscriptionLastDebitedAt: now }
        });
        continue;
      }

      const elapsedDays = todayIndex - getLocalDayIndex(lastDebitedAt, timeZone);
      const unitsToDebit = Math.min(candidate.balance, Math.max(0, elapsedDays));

      if (unitsToDebit <= 0) {
        continue;
      }

      await this.prisma.$transaction(async (tx) => {
        const updated = await tx.clientOffering.updateMany({
          where: {
            id: candidate.id,
            balance: candidate.balance,
            subscriptionLastDebitedAt: lastDebitedAt
          },
          data: {
            balance: { decrement: unitsToDebit },
            subscriptionLastDebitedAt: now
          }
        });

        if (updated.count !== 1) {
          return;
        }

        await tx.balanceTransaction.create({
          data: {
            clientOfferingId: candidate.id,
            appointmentId: null,
            paymentTransactionId: null,
            reason: BalanceTransactionReason.SubscriptionDayElapsed,
            unitsDelta: -unitsToDebit
          }
        });

        debitedCount += unitsToDebit;
      });
    }

    return debitedCount;
  }
}

function getLocalDayIndex(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);

  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}
