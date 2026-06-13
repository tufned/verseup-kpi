import { MiddlewareConsumer, Module, RequestMethod, type NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "../auth/auth.module";
import { StaffAuthController } from "./staff-auth.controller";
import { StaffGoogleCallbackMiddleware } from "./middleware/staff-google-callback.middleware";
import { StaffGoogleLinkService } from "./services/staff-google-link.service";

@Module({
  imports: [ConfigModule, AuthModule],
  controllers: [StaffAuthController],
  providers: [StaffGoogleLinkService, StaffGoogleCallbackMiddleware]
})
export class StaffAuthModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(StaffGoogleCallbackMiddleware).forRoutes({
      path: "auth/google/callback",
      method: RequestMethod.GET
    });
  }
}
