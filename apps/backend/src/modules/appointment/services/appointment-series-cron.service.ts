import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { SchedulerRegistry } from "@nestjs/schedule";
import { CronJob } from "cron";
import { AppointmentSeriesService } from "./appointment-series.service";

const APPOINTMENT_SERIES_CRON_NAME = "appointment-series-generation";
const APPOINTMENT_SERIES_DEFAULT_CRON = "0 10 0 * * *";

@Injectable()
export class AppointmentSeriesCronService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AppointmentSeriesCronService.name);

  constructor(
    private readonly seriesService: AppointmentSeriesService,
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry
  ) {}

  onModuleInit(): void {
    const cronTime =
      this.configService.get<string>("appointmentSeriesCron") ?? APPOINTMENT_SERIES_DEFAULT_CRON;
    const timeZone = this.configService.get<string>("schedulingTimeZone") ?? "Europe/Kyiv";

    if (this.schedulerRegistry.doesExist("cron", APPOINTMENT_SERIES_CRON_NAME)) {
      this.schedulerRegistry.deleteCronJob(APPOINTMENT_SERIES_CRON_NAME);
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
          "Recurring appointment generation cron failed",
          error instanceof Error ? error.stack : String(error)
        );
      }
    });

    this.schedulerRegistry.addCronJob(APPOINTMENT_SERIES_CRON_NAME, job);
    job.start();

    this.logger.log(`Scheduled recurring appointment generation with "${cronTime}" (${timeZone})`);
  }

  onModuleDestroy(): void {
    if (this.schedulerRegistry.doesExist("cron", APPOINTMENT_SERIES_CRON_NAME)) {
      this.schedulerRegistry.deleteCronJob(APPOINTMENT_SERIES_CRON_NAME);
    }
  }

  async handleCron(): Promise<void> {
    try {
      const createdCount = await this.seriesService.generateRollingHorizon();

      if (createdCount > 0) {
        this.logger.log(`Generated ${createdCount} recurring appointment(s)`);
      }
    } catch (error) {
      this.logger.error(
        "Recurring appointment generation cron failed",
        error instanceof Error ? error.stack : String(error)
      );
    }
  }
}
