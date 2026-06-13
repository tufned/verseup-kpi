import { Buffer } from "node:buffer";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { getAppAccessState, type GoogleIdentity } from "@verseup/core";
import type { Response } from "express";
import {
  resolvePublicTokenLookup,
  toPublicTokenSlug
} from "../../../common/utils/generate-public-token";
import { normalizeGoogleEmail } from "../../../common/utils/google-identity";
import { PrismaService } from "../../../prisma/prisma.service";
import {
  buildFrontendRedirectUrl,
  buildGoogleCallbackRedirectUri,
  getCookie,
  getCurrentRequestUrl,
  getRequiredCookie,
  type CookieScope
} from "../../auth/utils/auth-service.utils";
import { GoogleOidcService } from "../../auth/services/google-oidc.service";
import type { AuthRequest } from "../../auth/auth.types";
import {
  STAFF_GOOGLE_AUTH_CODE_VERIFIER_COOKIE,
  STAFF_GOOGLE_AUTH_CONTEXT_COOKIE,
  STAFF_GOOGLE_AUTH_NONCE_COOKIE,
  STAFF_GOOGLE_AUTH_STATE_COOKIE
} from "../staff-auth.constants";
import {
  clearStaffGoogleAuthCookies,
  setStaffGoogleAuthCookie
} from "../utils/staff-auth-cookie.utils";

const STAFF_AUTH_PROMPT = "select_account";
const STAFF_GOOGLE_LINKED_STATUS = "linked";
const DEFAULT_STAFF_GOOGLE_ERROR = "failed";

interface StaffGoogleAuthQuery {
  staffToken?: string;
  locale?: string;
  returnTo?: string;
}

interface StaffGoogleAuthContext {
  staffToken: string;
  returnTo: string;
  locale: "en" | "uk";
}

@Injectable()
export class StaffGoogleLinkService {
  private readonly frontendUrl: string;
  private readonly cookieScope: CookieScope;

  constructor(
    private readonly configService: ConfigService,
    private readonly googleOidcService: GoogleOidcService,
    private readonly prisma: PrismaService
  ) {
    this.frontendUrl = this.configService.get<string>("frontendUrl") ?? "";
    this.cookieScope = {
      domain: this.configService.get<string>("cookieDomain") ?? undefined,
      isProduction: process.env.NODE_ENV === "production"
    };
  }

  async redirectStaffToGoogle(
    request: AuthRequest,
    response: Response,
    query: StaffGoogleAuthQuery
  ): Promise<void> {
    const staff = await this.findStaffForAuth(query.staffToken);
    const staffToken = toPublicTokenSlug(staff.publicToken);
    const locale = query.locale === "uk" ? "uk" : "en";
    const returnTo = this.resolveReturnTo(query.returnTo, staffToken);
    const redirectUri = this.buildStaffGoogleCallbackRedirectUri(request);
    const { state, nonce, codeVerifier } = this.googleOidcService.generateAuthorizationContext();
    const authorizationUrl = await this.googleOidcService.buildAuthorizationUrl({
      redirectUri,
      state,
      nonce,
      codeVerifier,
      loginHint: staff.email ?? undefined,
      prompt: STAFF_AUTH_PROMPT
    });

    setStaffGoogleAuthCookie(response, STAFF_GOOGLE_AUTH_STATE_COOKIE, state, this.cookieScope);
    setStaffGoogleAuthCookie(response, STAFF_GOOGLE_AUTH_NONCE_COOKIE, nonce, this.cookieScope);
    setStaffGoogleAuthCookie(
      response,
      STAFF_GOOGLE_AUTH_CODE_VERIFIER_COOKIE,
      codeVerifier,
      this.cookieScope
    );
    setStaffGoogleAuthCookie(
      response,
      STAFF_GOOGLE_AUTH_CONTEXT_COOKIE,
      this.encodeContext({ staffToken, returnTo, locale }),
      this.cookieScope
    );

    response.redirect(authorizationUrl);
  }

  async handleStaffGoogleCallback(request: AuthRequest, response: Response): Promise<void> {
    const state = getRequiredCookie(request, STAFF_GOOGLE_AUTH_STATE_COOKIE);
    const nonce = getRequiredCookie(request, STAFF_GOOGLE_AUTH_NONCE_COOKIE);
    const codeVerifier = getRequiredCookie(request, STAFF_GOOGLE_AUTH_CODE_VERIFIER_COOKIE);
    const context = this.decodeContext(
      getRequiredCookie(request, STAFF_GOOGLE_AUTH_CONTEXT_COOKIE)
    );
    const callbackUrl = getCurrentRequestUrl(request);

    try {
      if (callbackUrl.searchParams.get("error")) {
        throw new UnauthorizedException("Google authentication was cancelled");
      }

      const identity = await this.googleOidcService.exchangeCodeForIdentity({
        callbackUrl,
        redirectUri: this.buildStaffGoogleCallbackRedirectUri(request),
        state,
        nonce,
        codeVerifier
      });

      if (!identity.emailVerified) {
        throw new UnauthorizedException("Google account email must be verified");
      }

      await this.bindStaffGoogleIdentity(context.staffToken, identity);

      clearStaffGoogleAuthCookies(response, this.cookieScope);
      response.redirect(this.withStaffGoogleStatus(context.returnTo, STAFF_GOOGLE_LINKED_STATUS));
    } catch (error) {
      clearStaffGoogleAuthCookies(response, this.cookieScope);
      response.redirect(this.withStaffGoogleStatus(context.returnTo, this.resolveErrorCode(error)));
    }
  }

  hasPendingStaffGoogleAuth(request: AuthRequest): boolean {
    return [
      STAFF_GOOGLE_AUTH_STATE_COOKIE,
      STAFF_GOOGLE_AUTH_NONCE_COOKIE,
      STAFF_GOOGLE_AUTH_CODE_VERIFIER_COOKIE,
      STAFF_GOOGLE_AUTH_CONTEXT_COOKIE
    ].every((name) => Boolean(getCookie(request, name)));
  }

  private async bindStaffGoogleIdentity(
    staffToken: string,
    identity: GoogleIdentity
  ): Promise<void> {
    const email = normalizeGoogleEmail(identity.email);
    const lookupTokens = [...new Set([resolvePublicTokenLookup(staffToken), staffToken])];

    const staff = await this.prisma.staff.findFirst({
      where: { publicToken: { in: lookupTokens } },
      select: {
        id: true,
        googleSub: true,
        user: {
          select: {
            appAccess: {
              select: {
                status: true,
                accessType: true,
                endsAt: true
              }
            }
          }
        }
      }
    });

    if (!staff || !getAppAccessState(staff.user.appAccess).hasTeamsAccess) {
      throw new UnauthorizedException("Staff page not found");
    }

    if (staff.googleSub && staff.googleSub !== identity.sub) {
      throw new UnauthorizedException("Staff page is linked to another Google account");
    }

    const existingStaffWithSub = await this.prisma.staff.findUnique({
      where: { googleSub: identity.sub },
      select: { id: true }
    });

    if (existingStaffWithSub && existingStaffWithSub.id !== staff.id) {
      throw new UnauthorizedException("Google account is already linked to another staff page");
    }

    await this.prisma.staff.update({
      where: { id: staff.id },
      data: {
        googleSub: identity.sub,
        googleEmail: email
      }
    });
  }

  private async findStaffForAuth(staffToken: string | undefined) {
    if (!staffToken) {
      throw new UnauthorizedException("Staff token is required");
    }

    const lookupTokens = [...new Set([resolvePublicTokenLookup(staffToken), staffToken])];
    const staff = await this.prisma.staff.findFirst({
      where: { publicToken: { in: lookupTokens } },
      select: {
        publicToken: true,
        email: true,
        user: {
          select: {
            appAccess: {
              select: {
                status: true,
                accessType: true,
                endsAt: true
              }
            }
          }
        }
      }
    });

    if (!staff || !getAppAccessState(staff.user.appAccess).hasTeamsAccess) {
      throw new UnauthorizedException("Staff page not found");
    }

    return staff;
  }

  private buildStaffGoogleCallbackRedirectUri(request: AuthRequest): string {
    return buildGoogleCallbackRedirectUri(request);
  }

  private resolveReturnTo(rawReturnTo: string | undefined, staffToken: string): string {
    const defaultPath = `/s/${encodeURIComponent(staffToken)}`;

    if (!rawReturnTo || !rawReturnTo.startsWith("/") || rawReturnTo.startsWith("//")) {
      return buildFrontendRedirectUrl(this.frontendUrl, defaultPath);
    }

    return buildFrontendRedirectUrl(this.frontendUrl, rawReturnTo);
  }

  private withStaffGoogleStatus(returnTo: string, code: string): string {
    const url = new URL(returnTo);
    url.searchParams.set("staffGoogle", code);
    return url.toString();
  }

  private resolveErrorCode(error: unknown): string {
    if (
      error instanceof UnauthorizedException &&
      String(error.message).includes("another Google account")
    ) {
      return "wrong_account";
    }

    return DEFAULT_STAFF_GOOGLE_ERROR;
  }

  private encodeContext(context: StaffGoogleAuthContext): string {
    return Buffer.from(JSON.stringify(context), "utf8").toString("base64url");
  }

  private decodeContext(value: string): StaffGoogleAuthContext {
    const parsed = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8")
    ) as StaffGoogleAuthContext;

    if (
      typeof parsed.staffToken !== "string" ||
      typeof parsed.returnTo !== "string" ||
      (parsed.locale !== "en" && parsed.locale !== "uk")
    ) {
      throw new UnauthorizedException("Invalid staff auth context");
    }

    return parsed;
  }
}
