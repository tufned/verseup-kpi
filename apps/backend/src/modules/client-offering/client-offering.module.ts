import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ClientOfferingController } from "./client-offering.controller";
import { ClientOfferingService } from "./client-offering.service";

@Module({
  imports: [ConfigModule],
  controllers: [ClientOfferingController],
  providers: [ClientOfferingService, JwtAuthGuard]
})
export class ClientOfferingModule {}
