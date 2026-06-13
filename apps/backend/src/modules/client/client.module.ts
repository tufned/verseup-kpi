import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ClientController } from "./client.controller";
import { ClientService } from "./client.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { AppointmentModule } from "../appointment/appointment.module";

@Module({
  imports: [ConfigModule, AppointmentModule],
  controllers: [ClientController],
  providers: [ClientService, JwtAuthGuard],
  exports: [ClientService]
})
export class ClientModule {}
