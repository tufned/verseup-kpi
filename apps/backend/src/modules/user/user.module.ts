import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { UserController } from "./user.controller";
import { UserService } from "./user.service";

@Module({
  imports: [ConfigModule],
  controllers: [UserController],
  providers: [UserService, JwtAuthGuard]
})
export class UserModule {}
