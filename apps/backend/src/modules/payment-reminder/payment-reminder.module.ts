import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { EmailModule } from "../email/email.module";
import { PrismaModule } from "../../prisma/prisma.module";
import { PaymentReminderService } from "./payment-reminder.service";

@Module({
  imports: [ConfigModule, EmailModule, PrismaModule],
  providers: [PaymentReminderService]
})
export class PaymentReminderModule {}
