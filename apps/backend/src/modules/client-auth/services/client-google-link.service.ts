import { Buffer } from "node:buffer";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { GoogleIdentity } from "@verseup/core";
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
  CLIENT_GOOGLE_AUTH_CODE_VERIFIER_COOKIE,
  CLIENT_GOOGLE_AUTH_CONTEXT_COOKIE,
  CLIENT_GOOGLE_AUTH_NONCE_COOKIE,
  CLIENT_GOOGLE_AUTH_STATE_COOKIE
} from "../client-auth.constants";
import {
  clearClientGoogleAuthCookies,
  setClientGoogleAuthCookie
} from "../utils/client-auth-cookie.utils";

const CLIENT_AUTH_PROMPT = "select_account";
const CLIENT_GOOGLE_LINKED_STATUS = "linked";
const DEFAULT_CLIENT_GOOGLE_ERROR = "failed";

interface ClientGoogleAuthQuery {
  clientToken?: string;
  locale?: string;
  returnTo?: string;
}

interface ClientGoogleAuthContext {
  clientToken: string;
  returnTo: string;
  locale: "en" | "uk";
}

@Injectable()
export class ClientGoogleLinkService {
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

  async redirectClientToGoogle(
    request: AuthRequest,
    response: Response,
    query: ClientGoogleAuthQuery
  ): Promise<void> {
    const client = await this.findClientForAuth(query.clientToken);
    const clientToken = toPublicTokenSlug(client.publicToken);
    const locale = query.locale === "uk" ? "uk" : "en";
    const returnTo = this.resolveReturnTo(query.returnTo, clientToken);
    const redirectUri = this.buildClientGoogleCallbackRedirectUri(request);
    const { state, nonce, codeVerifier } = this.googleOidcService.generateAuthorizationContext();
    const authorizationUrl = await this.googleOidcService.buildAuthorizationUrl({
      redirectUri,
      state,
      nonce,
      codeVerifier,
      loginHint: client.email,
      prompt: CLIENT_AUTH_PROMPT
    });

    setClientGoogleAuthCookie(response, CLIENT_GOOGLE_AUTH_STATE_COOKIE, state, this.cookieScope);
    setClientGoogleAuthCookie(response, CLIENT_GOOGLE_AUTH_NONCE_COOKIE, nonce, this.cookieScope);
    setClientGoogleAuthCookie(
      response,
      CLIENT_GOOGLE_AUTH_CODE_VERIFIER_COOKIE,
      codeVerifier,
      this.cookieScope
    );
    setClientGoogleAuthCookie(
      response,
      CLIENT_GOOGLE_AUTH_CONTEXT_COOKIE,
      this.encodeContext({ clientToken, returnTo, locale }),
      this.cookieScope
    );

    response.redirect(authorizationUrl);
  }

  async handleClientGoogleCallback(request: AuthRequest, response: Response): Promise<void> {
    const state = getRequiredCookie(request, CLIENT_GOOGLE_AUTH_STATE_COOKIE);
    const nonce = getRequiredCookie(request, CLIENT_GOOGLE_AUTH_NONCE_COOKIE);
    const codeVerifier = getRequiredCookie(request, CLIENT_GOOGLE_AUTH_CODE_VERIFIER_COOKIE);
    const context = this.decodeContext(
      getRequiredCookie(request, CLIENT_GOOGLE_AUTH_CONTEXT_COOKIE)
    );
    const callbackUrl = getCurrentRequestUrl(request);

    try {
      if (callbackUrl.searchParams.get("error")) {
        throw new UnauthorizedException("Google authentication was cancelled");
      }

      const identity = await this.googleOidcService.exchangeCodeForIdentity({
        callbackUrl,
        redirectUri: this.buildClientGoogleCallbackRedirectUri(request),
        state,
        nonce,
        codeVerifier
      });

      if (!identity.emailVerified) {
        throw new UnauthorizedException("Google account email must be verified");
      }

      await this.bindClientIdentity(context.clientToken, identity);

      clearClientGoogleAuthCookies(response, this.cookieScope);
      response.redirect(this.withClientGoogleStatus(context.returnTo, CLIENT_GOOGLE_LINKED_STATUS));
    } catch (error) {
      clearClientGoogleAuthCookies(response, this.cookieScope);
      response.redirect(
        this.withClientGoogleStatus(context.returnTo, this.resolveErrorCode(error))
      );
    }
  }

  hasPendingClientGoogleAuth(request: AuthRequest): boolean {
    return [
      CLIENT_GOOGLE_AUTH_STATE_COOKIE,
      CLIENT_GOOGLE_AUTH_NONCE_COOKIE,
      CLIENT_GOOGLE_AUTH_CODE_VERIFIER_COOKIE,
      CLIENT_GOOGLE_AUTH_CONTEXT_COOKIE
    ].every((name) => Boolean(getCookie(request, name)));
  }

  private async bindClientIdentity(clientToken: string, identity: GoogleIdentity): Promise<number> {
    const email = normalizeGoogleEmail(identity.email);
    const lookupTokens = [...new Set([resolvePublicTokenLookup(clientToken), clientToken])];

    const client = await this.prisma.client.findFirst({
      where: { publicToken: { in: lookupTokens }, archivedAt: null },
      select: {
        id: true,
        clientIdentity: {
          select: {
            id: true,
            googleSub: true
          }
        }
      }
    });

    if (!client) {
      throw new UnauthorizedException("Client page not found");
    }

    if (client.clientIdentity && client.clientIdentity.googleSub !== identity.sub) {
      throw new UnauthorizedException("Client page is linked to another Google account");
    }

    const clientIdentity = await this.prisma.clientIdentity.upsert({
      where: { googleSub: identity.sub },
      create: {
        googleSub: identity.sub,
        email,
        displayName: identity.name
      },
      update: {
        email,
        displayName: identity.name
      },
      select: { id: true }
    });

    await this.prisma.client.update({
      where: { id: client.id },
      data: {
        clientIdentityId: clientIdentity.id,
        email
      }
    });

    return clientIdentity.id;
  }

  private async findClientForAuth(clientToken: string | undefined) {
    if (!clientToken) {
      throw new UnauthorizedException("Client token is required");
    }

    const lookupTokens = [...new Set([resolvePublicTokenLookup(clientToken), clientToken])];
    const client = await this.prisma.client.findFirst({
      where: { publicToken: { in: lookupTokens }, archivedAt: null },
      select: {
        publicToken: true,
        email: true
      }
    });

    if (!client) {
      throw new UnauthorizedException("Client page not found");
    }

    return client;
  }

  private buildClientGoogleCallbackRedirectUri(request: AuthRequest): string {
    return buildGoogleCallbackRedirectUri(request);
  }

  private resolveReturnTo(rawReturnTo: string | undefined, clientToken: string): string {
    const defaultPath = `/c/${encodeURIComponent(clientToken)}`;

    if (!rawReturnTo || !rawReturnTo.startsWith("/") || rawReturnTo.startsWith("//")) {
      return buildFrontendRedirectUrl(this.frontendUrl, defaultPath);
    }

    return buildFrontendRedirectUrl(this.frontendUrl, rawReturnTo);
  }

  private withClientGoogleStatus(returnTo: string, code: string): string {
    const url = new URL(returnTo);
    url.searchParams.set("clientGoogle", code);
    return url.toString();
  }

  private resolveErrorCode(error: unknown): string {
    if (
      error instanceof UnauthorizedException &&
      String(error.message).includes("another Google account")
    ) {
      return "wrong_account";
    }

    return DEFAULT_CLIENT_GOOGLE_ERROR;
  }

  private encodeContext(context: ClientGoogleAuthContext): string {
    return Buffer.from(JSON.stringify(context), "utf8").toString("base64url");
  }

  private decodeContext(value: string): ClientGoogleAuthContext {
    const parsed = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8")
    ) as ClientGoogleAuthContext;

    if (
      typeof parsed.clientToken !== "string" ||
      typeof parsed.returnTo !== "string" ||
      (parsed.locale !== "en" && parsed.locale !== "uk")
    ) {
      throw new UnauthorizedException("Invalid client auth context");
    }

    return parsed;
  }
}
