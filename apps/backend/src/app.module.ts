import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { ScheduleModule } from "@nestjs/schedule";
import { validateEnv } from "./common/utils/validate-env";
import envConfig from "./config/env.config";
import { AuthModule } from "./modules/auth/auth.module";
import { OfferingModule } from "./modules/offering/offering.module";
import { UserModule } from "./modules/user/user.module";
import { PrismaModule } from "./prisma/prisma.module";
import { JwtModule } from "@nestjs/jwt";
import { ClientGroupModule } from "./modules/client-group/client-group.module";
import { ClientModule } from "./modules/client/client.module";
import { ClientAuthModule } from "./modules/client-auth/client-auth.module";
import { ClientOfferingModule } from "./modules/client-offering/client-offering.module";
import { PaymentModule } from "./modules/payment/payment.module";
import { AppointmentModule } from "./modules/appointment/appointment.module";
import { EmailModule } from "./modules/email/email.module";
import { PaymentReminderModule } from "./modules/payment-reminder/payment-reminder.module";
import { SubscriptionBalanceModule } from "./modules/subscription-balance/subscription-balance.module";
import { AppAccessModule } from "./modules/app-access/app-access.module";
import { NotificationModule } from "./modules/notification/notification.module";
import { FeedbackModule } from "./modules/feedback/feedback.module";
import { StaffModule } from "./modules/staff/staff.module";
import { StaffAuthModule } from "./modules/staff-auth/staff-auth.module";
import { VocabularyModule } from "./modules/vocabulary/vocabulary.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [envConfig],
      validate: validateEnv
    }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>("jwtAccessSecret")
      })
    }),
    ScheduleModule.forRoot(),
    PrismaModule,
    EmailModule,
    AppAccessModule,
    AuthModule,
    ClientAuthModule,
    UserModule,
    OfferingModule,
    ClientModule,
    ClientOfferingModule,
    ClientGroupModule,
    PaymentModule,
    NotificationModule,
    AppointmentModule,
    PaymentReminderModule,
    SubscriptionBalanceModule,
    FeedbackModule,
    StaffModule,
    StaffAuthModule,
    VocabularyModule
  ]
})
export class AppModule {}
