import { randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { accessTokenPayloadSchema, type AccessTokenPayload } from "@verseup/core";
import {
  hashValue,
  parseDurationToMs,
  parseDurationToSeconds,
  safeEqualHex
} from "../utils/token-service.utils";

interface RefreshTokenValue {
  token: string;
  hash: string;
}

@Injectable()
export class TokenService {
  private readonly accessTokenExpiresInSeconds: number;
  private readonly refreshTokenTtlMs: number;

  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService
  ) {
    this.accessTokenExpiresInSeconds = parseDurationToSeconds(
      this.configService.get<string>("accessTokenTtl") ?? "15m"
    );
    this.refreshTokenTtlMs = parseDurationToMs(
      this.configService.get<string>("refreshTokenTtl") ?? "7d"
    );
  }

  async signAccessToken(payload: AccessTokenPayload): Promise<string> {
    return this.jwtService.signAsync(accessTokenPayloadSchema.parse(payload), {
      expiresIn: this.accessTokenExpiresInSeconds
    });
  }

  getAccessTokenExpiresInSeconds(): number {
    return this.accessTokenExpiresInSeconds;
  }

  getRefreshTokenExpiryDate(): Date {
    return new Date(Date.now() + this.refreshTokenTtlMs);
  }

  getRefreshTokenMaxAge(): number {
    return this.refreshTokenTtlMs;
  }

  createRefreshToken(sessionId: number): RefreshTokenValue {
    const secret = randomBytes(48).toString("base64url");
    const token = `${sessionId}.${secret}`;

    return {
      token,
      hash: hashValue(token)
    };
  }

  createPlaceholderHash(): string {
    return hashValue(`pending.${randomBytes(32).toString("hex")}`);
  }

  parseSessionIdFromRefreshToken(refreshToken: string): number | null {
    const [sessionIdRaw, secret, ...rest] = refreshToken.split(".");

    if (!sessionIdRaw || !secret || rest.length > 0) {
      return null;
    }

    const sessionId = Number(sessionIdRaw);

    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      return null;
    }

    return sessionId;
  }

  refreshTokenMatches(refreshToken: string, expectedHash: string): boolean {
    return safeEqualHex(hashValue(refreshToken), expectedHash);
  }
}
