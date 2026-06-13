import type { Response } from "express";
import { buildCookieOptions, type CookieScope } from "../../auth/utils/auth-service.utils";
import {
  CLIENT_GOOGLE_AUTH_CODE_VERIFIER_COOKIE,
  CLIENT_GOOGLE_AUTH_CONTEXT_COOKIE,
  CLIENT_GOOGLE_AUTH_COOKIE_PATH,
  CLIENT_GOOGLE_AUTH_COOKIE_TTL_MS,
  CLIENT_GOOGLE_AUTH_NONCE_COOKIE,
  CLIENT_GOOGLE_AUTH_STATE_COOKIE
} from "../client-auth.constants";

export const CLIENT_GOOGLE_AUTH_COOKIE_NAMES = [
  CLIENT_GOOGLE_AUTH_STATE_COOKIE,
  CLIENT_GOOGLE_AUTH_NONCE_COOKIE,
  CLIENT_GOOGLE_AUTH_CODE_VERIFIER_COOKIE,
  CLIENT_GOOGLE_AUTH_CONTEXT_COOKIE
] as const;

export function setClientGoogleAuthCookie(
  response: Response,
  name: string,
  value: string,
  scope: CookieScope
): void {
  response.cookie(
    name,
    value,
    buildCookieOptions(scope, CLIENT_GOOGLE_AUTH_COOKIE_PATH, CLIENT_GOOGLE_AUTH_COOKIE_TTL_MS)
  );
}

export function clearClientGoogleAuthCookies(response: Response, scope: CookieScope): void {
  const options = buildCookieOptions(scope, CLIENT_GOOGLE_AUTH_COOKIE_PATH);

  for (const name of CLIENT_GOOGLE_AUTH_COOKIE_NAMES) {
    response.clearCookie(name, options);
  }
}
