import { MiddlewareConsumer, Module, RequestMethod, type NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "../auth/auth.module";
import { ClientAuthController } from "./client-auth.controller";
import { ClientGoogleCallbackMiddleware } from "./middleware/client-google-callback.middleware";
import { ClientGoogleLinkService } from "./services/client-google-link.service";

@Module({
  imports: [ConfigModule, AuthModule],
  controllers: [ClientAuthController],
  providers: [ClientGoogleLinkService, ClientGoogleCallbackMiddleware]
})
export class ClientAuthModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(ClientGoogleCallbackMiddleware).forRoutes({
      path: "auth/google/callback",
      method: RequestMethod.GET
    });
  }
}
