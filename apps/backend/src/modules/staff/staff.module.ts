import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { StaffController } from "./staff.controller";
import { StaffPublicController } from "./staff-public.controller";
import { StaffService } from "./staff.service";
import { StaffPublicService } from "./staff-public.service";
import { StaffPublicAppointmentService } from "./staff-public-appointment.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { AppointmentModule } from "../appointment/appointment.module";
import { NotificationModule } from "../notification/notification.module";

@Module({
  imports: [ConfigModule, AppointmentModule, NotificationModule],
  controllers: [StaffController, StaffPublicController],
  providers: [StaffService, StaffPublicService, StaffPublicAppointmentService, JwtAuthGuard]
})
export class StaffModule {}
