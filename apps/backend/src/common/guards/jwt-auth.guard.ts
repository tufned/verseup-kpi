import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { accessTokenPayloadSchema } from "@verseup/core";
import type { AuthenticatedRequest } from "../types/auth.types";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.get("authorization") ?? request.get("Authorization");

    if (!header || !header.startsWith("Bearer ")) {
      throw new UnauthorizedException("Missing or malformed Authorization header");
    }

    const token = header.slice("Bearer ".length).trim();

    if (!token) {
      throw new UnauthorizedException("Access token is empty");
    }

    try {
      const rawPayload = await this.jwtService.verifyAsync<{ sub: unknown; sid: unknown }>(token, {
        secret: this.configService.get<string>("jwtAccessSecret")
      });
      const payload = accessTokenPayloadSchema.parse({
        sub: rawPayload.sub,
        sid: rawPayload.sid
      });

      request.user = { id: payload.sub, sessionId: payload.sid };

      return true;
    } catch {
      throw new UnauthorizedException("Invalid access token");
    }
  }
}
