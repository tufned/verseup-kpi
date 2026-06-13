import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../../../prisma/prisma.service";
import { REFRESH_TOKEN_ROTATION_GRACE_MS } from "../auth.constants";
import {
  buildSessionCreateData,
  buildSessionRotationData,
  sessionWithUserInclude
} from "../utils/session-service.utils";
import { TokenService } from "./token.service";
import type { AuthSessionContext, SessionWithUser } from "../auth.types";

@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService
  ) {}

  async createSessionForUser(userId: number, context: AuthSessionContext) {
    const expiresAt = this.tokenService.getRefreshTokenExpiryDate();
    const session = await this.prisma.session.create({
      data: buildSessionCreateData(
        userId,
        context,
        expiresAt,
        this.tokenService.createPlaceholderHash()
      )
    });
    const refreshTokenValue = this.tokenService.createRefreshToken(session.id);
    const updatedSession = await this.prisma.session.update({
      where: { id: session.id },
      data: { refreshTokenHash: refreshTokenValue.hash }
    });

    return { session: updatedSession, refreshToken: refreshTokenValue.token };
  }

  async validateSessionByRefreshToken(refreshToken: string): Promise<SessionWithUser> {
    const sessionId = this.tokenService.parseSessionIdFromRefreshToken(refreshToken);

    if (!sessionId) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const session = await this.validateSessionById(sessionId);

    if (this.tokenService.refreshTokenMatches(refreshToken, session.refreshTokenHash)) {
      return session;
    }

    if (this.previousRefreshTokenMatches(refreshToken, session)) {
      return session;
    }

    throw new UnauthorizedException("Refresh token mismatch");
  }

  private async validateSessionById(sessionId: number): Promise<SessionWithUser> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: sessionWithUserInclude
    });

    if (!session) {
      throw new UnauthorizedException("Session not found");
    }

    if (session.revokedAt) {
      throw new UnauthorizedException("Session has been revoked");
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      await this.revokeSession(session.id);
      throw new UnauthorizedException("Session has expired");
    }

    return session;
  }

  async rotateRefreshToken(sessionId: number, context: AuthSessionContext) {
    let session = await this.validateSessionById(sessionId);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const refreshTokenValue = this.tokenService.createRefreshToken(sessionId);
      const previousRefreshTokenHash = session.refreshTokenHash;
      const updateResult = await this.prisma.session.updateMany({
        where: {
          id: sessionId,
          revokedAt: null,
          refreshTokenHash: previousRefreshTokenHash
        },
        data: buildSessionRotationData(
          context,
          refreshTokenValue.hash,
          previousRefreshTokenHash,
          new Date(Date.now() + REFRESH_TOKEN_ROTATION_GRACE_MS)
        )
      });

      if (updateResult.count === 1) {
        const updatedSession = await this.validateSessionById(sessionId);
        return { session: updatedSession, refreshToken: refreshTokenValue.token };
      }

      session = await this.validateSessionById(sessionId);
    }

    throw new UnauthorizedException("Unable to rotate refresh token");
  }

  async revokeSession(sessionId: number): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() }
    });
  }

  async revokeSessionByRefreshToken(refreshToken: string): Promise<void> {
    const sessionId = this.tokenService.parseSessionIdFromRefreshToken(refreshToken);

    if (sessionId) {
      await this.revokeSession(sessionId);
    }
  }

  private previousRefreshTokenMatches(refreshToken: string, session: SessionWithUser): boolean {
    if (!session.previousRefreshTokenHash || !session.previousRefreshTokenExpiresAt) {
      return false;
    }

    if (session.previousRefreshTokenExpiresAt.getTime() <= Date.now()) {
      return false;
    }

    return this.tokenService.refreshTokenMatches(refreshToken, session.previousRefreshTokenHash);
  }
}
