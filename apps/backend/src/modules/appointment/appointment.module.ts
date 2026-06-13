import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { EmailModule } from "../email/email.module";
import { PrismaModule } from "../../prisma/prisma.module";
import { AppointmentController } from "./appointment.controller";
import { AppointmentService } from "./appointment.service";
import { AppointmentRepository } from "./repositories/appointment.repository";
import { AppointmentAutoCompleteService } from "./services/appointment-auto-complete.service";
import { AppointmentAvailabilityService } from "./services/appointment-availability.service";
import { AppointmentClientReminderService } from "./services/appointment-client-reminder.service";
import { AppointmentCancellationService } from "./services/appointment-cancellation.service";
import { AppointmentChargeService } from "./services/appointment-charge.service";
import { AppointmentCreationService } from "./services/appointment-creation.service";
import { AppointmentLifecycleService } from "./services/appointment-lifecycle.service";
import { AppointmentNotificationService } from "./services/appointment-notification.service";
import { AppointmentReadService } from "./services/appointment-read.service";
import { AppointmentReschedulingService } from "./services/appointment-rescheduling.service";
import { AppointmentSeriesCronService } from "./services/appointment-series-cron.service";
import { AppointmentSeriesService } from "./services/appointment-series.service";
import { CancellationPolicyService } from "./services/cancellation-policy.service";

@Module({
  imports: [ConfigModule, EmailModule, PrismaModule],
  controllers: [AppointmentController],
  providers: [
    AppointmentService,
    AppointmentReadService,
    AppointmentAvailabilityService,
    AppointmentCreationService,
    AppointmentLifecycleService,
    AppointmentCancellationService,
    AppointmentReschedulingService,
    AppointmentSeriesService,
    AppointmentSeriesCronService,
    AppointmentNotificationService,
    AppointmentClientReminderService,
    AppointmentRepository,
    AppointmentChargeService,
    AppointmentAutoCompleteService,
    CancellationPolicyService,
    JwtAuthGuard
  ],
  exports: [AppointmentService]
})
export class AppointmentModule {}
