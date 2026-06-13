import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ClientGroupController } from "./client-group.controller";
import { ClientGroupService } from "./client-group.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@Module({
  imports: [ConfigModule],
  controllers: [ClientGroupController],
  providers: [ClientGroupService, JwtAuthGuard]
})
export class ClientGroupModule {}
