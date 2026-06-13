import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { EmailModule } from "../email/email.module";
import { AuthController } from "./auth.controller";
import { AuthService } from "./services/auth.service";
import { AuthUserService } from "./services/auth-user.service";
import { GoogleOidcService } from "./services/google-oidc.service";
import { SessionService } from "./services/session.service";
import { TokenService } from "./services/token.service";

@Module({
  imports: [ConfigModule, EmailModule],
  controllers: [AuthController],
  providers: [AuthService, AuthUserService, GoogleOidcService, SessionService, TokenService],
  exports: [GoogleOidcService, SessionService, TokenService]
})
export class AuthModule {}
