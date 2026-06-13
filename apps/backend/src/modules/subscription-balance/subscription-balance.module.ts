import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "../../prisma/prisma.module";
import { SubscriptionBalanceService } from "./subscription-balance.service";

@Module({
  imports: [ConfigModule, PrismaModule],
  providers: [SubscriptionBalanceService],
  exports: [SubscriptionBalanceService]
})
export class SubscriptionBalanceModule {}
