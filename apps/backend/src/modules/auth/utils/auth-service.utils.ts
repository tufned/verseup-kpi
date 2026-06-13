import { InternalServerErrorException, UnauthorizedException } from "@nestjs/common";
import { authMapper, type AuthMeDto } from "@verseup/core";
import type { CookieOptions, Response } from "express";
import {
  GOOGLE_AUTH_CODE_VERIFIER_COOKIE,
  GOOGLE_AUTH_COOKIE_PATH,
  GOOGLE_AUTH_COOKIE_TTL_MS,
  GOOGLE_AUTH_NONCE_COOKIE,
  GOOGLE_AUTH_STATE_COOKIE,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH
} from "../auth.constants";
import type { AuthRequest, AuthSessionContext, SessionWithUser } from "../auth.types";

export interface CookieScope {
  domain?: string;
  isProduction: boolean;
}

export const GOOGLE_AUTH_COOKIE_NAMES = [
  GOOGLE_AUTH_STATE_COOKIE,
  GOOGLE_AUTH_NONCE_COOKIE,
  GOOGLE_AUTH_CODE_VERIFIER_COOKIE
] as const;

export function buildAuthMeResponse(session: SessionWithUser): AuthMeDto {
  return authMapper.toMeDTO({
    user: session.user,
    session
  });
}

export function getRequestOrigin(request: AuthRequest): string {
  const forwardedProto = request.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const forwardedHost = request.get("x-forwarded-host")?.split(",")[0]?.trim();
  const protocol = forwardedProto || request.protocol;
  const host = forwardedHost || request.get("host");

  if (!host) {
    throw new InternalServerErrorException("Request host header is missing");
  }

  return `${protocol}://${host}`;
}

export function getCurrentRequestUrl(request: AuthRequest): URL {
  return new URL(request.originalUrl, getRequestOrigin(request));
}

export function buildGoogleCallbackRedirectUri(request: AuthRequest): string {
  return new URL("/api/auth/google/callback", getRequestOrigin(request)).toString();
}

export function buildFrontendRedirectUrl(frontendUrl: string, pathname: string): string {
  return new URL(pathname, frontendUrl).toString();
}

export function getSessionContext(request: AuthRequest): AuthSessionContext {
  return {
    ip: request.ip ?? null,
    userAgent: request.get("user-agent") ?? null
  };
}

export function getCookie(request: AuthRequest, name: string): string | null {
  return request.cookies?.[name] ?? null;
}

export function getRequiredCookie(request: AuthRequest, name: string): string {
  const value = getCookie(request, name);

  if (!value) {
    throw new UnauthorizedException("Required authentication cookie is missing");
  }

  return value;
}

export function buildCookieOptions(
  scope: CookieScope,
  path: string,
  maxAge?: number
): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: scope.isProduction,
    path,
    ...(maxAge !== undefined ? { maxAge } : {}),
    ...(scope.domain ? { domain: scope.domain } : {})
  };
}

export function setGoogleAuthCookie(
  response: Response,
  name: string,
  value: string,
  scope: CookieScope
): void {
  response.cookie(
    name,
    value,
    buildCookieOptions(scope, GOOGLE_AUTH_COOKIE_PATH, GOOGLE_AUTH_COOKIE_TTL_MS)
  );
}

export function clearGoogleAuthCookies(response: Response, scope: CookieScope): void {
  const options = buildCookieOptions(scope, GOOGLE_AUTH_COOKIE_PATH);

  for (const name of GOOGLE_AUTH_COOKIE_NAMES) {
    response.clearCookie(name, options);
  }
}

export function setRefreshTokenCookie(
  response: Response,
  refreshToken: string,
  scope: CookieScope,
  maxAge: number
): void {
  response.cookie(
    REFRESH_COOKIE_NAME,
    refreshToken,
    buildCookieOptions(scope, REFRESH_COOKIE_PATH, maxAge)
  );
}

export function clearRefreshTokenCookie(response: Response, scope: CookieScope): void {
  response.clearCookie(REFRESH_COOKIE_NAME, buildCookieOptions(scope, REFRESH_COOKIE_PATH));
}
