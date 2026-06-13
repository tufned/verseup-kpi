import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { SchedulerRegistry } from "@nestjs/schedule";
import { CronJob } from "cron";
import {
  APPOINTMENT_CLIENT_REMINDER_CRON_NAME,
  APPOINTMENT_CLIENT_REMINDER_DEFAULT_CRON,
  APPOINTMENT_CLIENT_REMINDER_DEFAULT_TIME_ZONE
} from "../appointment-notification.constants";
import { AppointmentNotificationService } from "./appointment-notification.service";

@Injectable()
export class AppointmentClientReminderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AppointmentClientReminderService.name);

  constructor(
    private readonly notificationService: AppointmentNotificationService,
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry
  ) {}

  onModuleInit(): void {
    const cronTime =
      this.configService.get<string>("appointmentReminderCron") ??
      APPOINTMENT_CLIENT_REMINDER_DEFAULT_CRON;
    const timeZone =
      this.configService.get<string>("appointmentReminderTimeZone") ??
      APPOINTMENT_CLIENT_REMINDER_DEFAULT_TIME_ZONE;

    if (this.schedulerRegistry.doesExist("cron", APPOINTMENT_CLIENT_REMINDER_CRON_NAME)) {
      this.schedulerRegistry.deleteCronJob(APPOINTMENT_CLIENT_REMINDER_CRON_NAME);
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
          "Appointment reminder cron failed",
          error instanceof Error ? error.stack : String(error)
        );
      }
    });

    this.schedulerRegistry.addCronJob(APPOINTMENT_CLIENT_REMINDER_CRON_NAME, job);
    job.start();

    this.logger.log(`Scheduled appointment reminders with "${cronTime}" (${timeZone})`);
  }

  onModuleDestroy(): void {
    if (this.schedulerRegistry.doesExist("cron", APPOINTMENT_CLIENT_REMINDER_CRON_NAME)) {
      this.schedulerRegistry.deleteCronJob(APPOINTMENT_CLIENT_REMINDER_CRON_NAME);
    }
  }

  async handleCron(): Promise<void> {
    if (!this.configService.get<boolean>("appointmentRemindersEnabled")) {
      return;
    }

    try {
      const sentCount = await this.notificationService.sendUpcomingClientReminders();

      if (sentCount > 0) {
        this.logger.log(`Sent ${sentCount} appointment reminder email batch(es)`);
      }
    } catch (error) {
      this.logger.error(
        "Appointment reminder cron failed",
        error instanceof Error ? error.stack : String(error)
      );
    }
  }
}
