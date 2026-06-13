import { Global, Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AppAccessGuard } from "../../common/guards/app-access.guard";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { TeamsAppAccessGuard } from "../../common/guards/teams-app-access.guard";
import { PrismaModule } from "../../prisma/prisma.module";
import { EmailModule } from "../email/email.module";
import { AppAccessController } from "./app-access.controller";
import { AppAccessReminderService } from "./app-access-reminder.service";
import { AppAccessService } from "./app-access.service";

@Global()
@Module({
  imports: [ConfigModule, EmailModule, PrismaModule],
  controllers: [AppAccessController],
  providers: [
    AppAccessService,
    AppAccessGuard,
    TeamsAppAccessGuard,
    AppAccessReminderService,
    JwtAuthGuard
  ],
  exports: [AppAccessService, AppAccessGuard, TeamsAppAccessGuard]
})
export class AppAccessModule {}
