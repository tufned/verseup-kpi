import { TOKEN_AUTH } from "@verseup/core";

export const ACCESS_TOKEN_TYPE = "Bearer";
export const DEFAULT_POST_LOGIN_PATH = "/appointments";
export const DEFAULT_POST_ONBOARDING_PATH = "/onboarding";
export const GOOGLE_ISSUER_URL = "https://accounts.google.com";
export const GOOGLE_SCOPE = "openid email profile";
export const GOOGLE_AUTH_STATE_COOKIE = "google_oidc_state";
export const GOOGLE_AUTH_NONCE_COOKIE = "google_oidc_nonce";
export const GOOGLE_AUTH_CODE_VERIFIER_COOKIE = "google_oidc_code_verifier";
export const GOOGLE_AUTH_COOKIE_PATH = "/api/auth/google";
export const GOOGLE_AUTH_COOKIE_TTL_MS = 10 * 60 * 1000;
export const REFRESH_COOKIE_NAME = TOKEN_AUTH.REFRESH;
export const REFRESH_COOKIE_PATH = "/";
export const REFRESH_TOKEN_ROTATION_GRACE_MS = 2 * 60 * 1000;
