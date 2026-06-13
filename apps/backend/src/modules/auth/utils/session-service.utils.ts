import type { AuthSessionContext } from "../auth.types";

export const sessionWithUserInclude = {
  user: {
    include: {
      appAccess: true
    }
  }
} as const;

export function buildSessionCreateData(
  userId: number,
  context: AuthSessionContext,
  expiresAt: Date,
  refreshTokenHash: string
) {
  return {
    userId,
    refreshTokenHash,
    expiresAt,
    lastUsedAt: new Date(),
    ip: context.ip,
    userAgent: context.userAgent
  };
}

export function buildSessionRotationData(
  context: AuthSessionContext,
  refreshTokenHash: string,
  previousRefreshTokenHash: string,
  previousRefreshTokenExpiresAt: Date
) {
  return {
    refreshTokenHash,
    previousRefreshTokenHash,
    previousRefreshTokenExpiresAt,
    lastUsedAt: new Date(),
    ip: context.ip,
    userAgent: context.userAgent
  };
}
