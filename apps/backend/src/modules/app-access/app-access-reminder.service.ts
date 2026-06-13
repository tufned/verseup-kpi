import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { SchedulerRegistry } from "@nestjs/schedule";
import { CronJob } from "cron";
import {
  APP_ACCESS_REMINDER_CRON_NAME,
  APP_ACCESS_REMINDER_DEFAULT_CRON,
  APP_ACCESS_REMINDER_DEFAULT_TIME_ZONE
} from "./app-access.constants";
import { AppAccessService } from "./app-access.service";

@Injectable()
export class AppAccessReminderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AppAccessReminderService.name);

  constructor(
    private readonly appAccessService: AppAccessService,
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry
  ) {}

  onModuleInit(): void {
    const cronTime =
      this.configService.get<string>("appAccessReminderCron") ?? APP_ACCESS_REMINDER_DEFAULT_CRON;
    const timeZone =
      this.configService.get<string>("appAccessReminderTimeZone") ??
      APP_ACCESS_REMINDER_DEFAULT_TIME_ZONE;

    if (this.schedulerRegistry.doesExist("cron", APP_ACCESS_REMINDER_CRON_NAME)) {
      this.schedulerRegistry.deleteCronJob(APP_ACCESS_REMINDER_CRON_NAME);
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
          "App access reminder cron failed",
          error instanceof Error ? error.stack : String(error)
        );
      }
    });

    this.schedulerRegistry.addCronJob(APP_ACCESS_REMINDER_CRON_NAME, job);
    job.start();

    this.logger.log(`Scheduled app access reminders with "${cronTime}" (${timeZone})`);
  }

  onModuleDestroy(): void {
    if (this.schedulerRegistry.doesExist("cron", APP_ACCESS_REMINDER_CRON_NAME)) {
      this.schedulerRegistry.deleteCronJob(APP_ACCESS_REMINDER_CRON_NAME);
    }
  }

  async handleCron(): Promise<void> {
    if (!this.configService.get<boolean>("appAccessRemindersEnabled")) {
      return;
    }

    try {
      const sentCount = await this.appAccessService.sendTrialEndingReminders();

      if (sentCount > 0) {
        this.logger.log(`Sent ${sentCount} app access reminder email(s)`);
      }
    } catch (error) {
      this.logger.error(
        "App access reminder cron failed",
        error instanceof Error ? error.stack : String(error)
      );
    }
  }
}
