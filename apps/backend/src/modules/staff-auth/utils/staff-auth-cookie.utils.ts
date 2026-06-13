import type { Response } from "express";
import { buildCookieOptions, type CookieScope } from "../../auth/utils/auth-service.utils";
import {
  STAFF_GOOGLE_AUTH_CODE_VERIFIER_COOKIE,
  STAFF_GOOGLE_AUTH_CONTEXT_COOKIE,
  STAFF_GOOGLE_AUTH_COOKIE_PATH,
  STAFF_GOOGLE_AUTH_COOKIE_TTL_MS,
  STAFF_GOOGLE_AUTH_NONCE_COOKIE,
  STAFF_GOOGLE_AUTH_STATE_COOKIE
} from "../staff-auth.constants";

export const STAFF_GOOGLE_AUTH_COOKIE_NAMES = [
  STAFF_GOOGLE_AUTH_STATE_COOKIE,
  STAFF_GOOGLE_AUTH_NONCE_COOKIE,
  STAFF_GOOGLE_AUTH_CODE_VERIFIER_COOKIE,
  STAFF_GOOGLE_AUTH_CONTEXT_COOKIE
] as const;

export function setStaffGoogleAuthCookie(
  response: Response,
  name: string,
  value: string,
  scope: CookieScope
): void {
  response.cookie(
    name,
    value,
    buildCookieOptions(scope, STAFF_GOOGLE_AUTH_COOKIE_PATH, STAFF_GOOGLE_AUTH_COOKIE_TTL_MS)
  );
}

export function clearStaffGoogleAuthCookies(response: Response, scope: CookieScope): void {
  const options = buildCookieOptions(scope, STAFF_GOOGLE_AUTH_COOKIE_PATH);

  for (const name of STAFF_GOOGLE_AUTH_COOKIE_NAMES) {
    response.clearCookie(name, options);
  }
}
