import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { OfferingController } from "./offering.controller";
import { OfferingService } from "./offering.service";

@Module({
  imports: [ConfigModule],
  controllers: [OfferingController],
  providers: [OfferingService, JwtAuthGuard]
})
export class OfferingModule {}
