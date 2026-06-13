import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { EmailModule } from "../email/email.module";
import { PrismaModule } from "../../prisma/prisma.module";
import { PaymentController } from "./payment.controller";
import { PaymentService } from "./payment.service";

@Module({
  imports: [ConfigModule, EmailModule, PrismaModule],
  controllers: [PaymentController],
  providers: [PaymentService, JwtAuthGuard]
})
export class PaymentModule {}
