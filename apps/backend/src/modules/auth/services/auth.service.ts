import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { authMapper, type AuthMeDto, type AuthRefreshDto } from "@verseup/core";
import type { Response } from "express";
import {
  ACCESS_TOKEN_TYPE,
  DEFAULT_POST_LOGIN_PATH,
  DEFAULT_POST_ONBOARDING_PATH,
  GOOGLE_AUTH_CODE_VERIFIER_COOKIE,
  GOOGLE_AUTH_NONCE_COOKIE,
  GOOGLE_AUTH_STATE_COOKIE,
  REFRESH_COOKIE_NAME
} from "../auth.constants";
import type { AuthRequest } from "../auth.types";
import {
  buildAuthMeResponse,
  buildFrontendRedirectUrl,
  buildGoogleCallbackRedirectUri,
  clearGoogleAuthCookies,
  clearRefreshTokenCookie,
  getCookie,
  getCurrentRequestUrl,
  getRequiredCookie,
  getSessionContext,
  setGoogleAuthCookie,
  setRefreshTokenCookie,
  type CookieScope
} from "../utils/auth-service.utils";
import { AuthUserService } from "./auth-user.service";
import { GoogleOidcService } from "./google-oidc.service";
import { SessionService } from "./session.service";
import { TokenService } from "./token.service";

@Injectable()
export class AuthService {
  private readonly frontendUrl: string;
  private readonly cookieScope: CookieScope;

  constructor(
    private readonly authUserService: AuthUserService,
    private readonly configService: ConfigService,
    private readonly googleOidcService: GoogleOidcService,
    private readonly sessionService: SessionService,
    private readonly tokenService: TokenService
  ) {
    this.frontendUrl = this.configService.get<string>("frontendUrl") ?? "";
    this.cookieScope = {
      domain: this.configService.get<string>("cookieDomain") ?? undefined,
      isProduction: process.env.NODE_ENV === "production"
    };
  }

  async redirectToGoogle(request: AuthRequest, response: Response): Promise<void> {
    const redirectUri = buildGoogleCallbackRedirectUri(request);
    const { state, nonce, codeVerifier } = this.googleOidcService.generateAuthorizationContext();
    const authorizationUrl = await this.googleOidcService.buildAuthorizationUrl({
      redirectUri,
      state,
      nonce,
      codeVerifier
    });

    setGoogleAuthCookie(response, GOOGLE_AUTH_STATE_COOKIE, state, this.cookieScope);
    setGoogleAuthCookie(response, GOOGLE_AUTH_NONCE_COOKIE, nonce, this.cookieScope);
    setGoogleAuthCookie(response, GOOGLE_AUTH_CODE_VERIFIER_COOKIE, codeVerifier, this.cookieScope);

    response.redirect(authorizationUrl);
  }

  async handleGoogleCallback(request: AuthRequest, response: Response): Promise<void> {
    const state = getRequiredCookie(request, GOOGLE_AUTH_STATE_COOKIE);
    const nonce = getRequiredCookie(request, GOOGLE_AUTH_NONCE_COOKIE);
    const codeVerifier = getRequiredCookie(request, GOOGLE_AUTH_CODE_VERIFIER_COOKIE);
    const callbackUrl = getCurrentRequestUrl(request);

    try {
      if (callbackUrl.searchParams.get("error")) {
        throw new UnauthorizedException("Google authentication was cancelled");
      }

      const identity = await this.googleOidcService.exchangeCodeForIdentity({
        callbackUrl,
        redirectUri: buildGoogleCallbackRedirectUri(request),
        state,
        nonce,
        codeVerifier
      });

      if (!identity.emailVerified) {
        throw new UnauthorizedException("Google account email must be verified");
      }

      const user = await this.authUserService.ensureUserForGoogleIdentity(identity);
      const { refreshToken } = await this.sessionService.createSessionForUser(
        user.id,
        getSessionContext(request)
      );

      setRefreshTokenCookie(
        response,
        refreshToken,
        this.cookieScope,
        this.tokenService.getRefreshTokenMaxAge()
      );
      clearGoogleAuthCookies(response, this.cookieScope);
      response.redirect(
        buildFrontendRedirectUrl(
          this.frontendUrl,
          user.onboardingCompleted ? DEFAULT_POST_LOGIN_PATH : DEFAULT_POST_ONBOARDING_PATH
        )
      );
    } catch (error) {
      clearGoogleAuthCookies(response, this.cookieScope);
      throw error;
    }
  }

  async refreshSession(request: AuthRequest, response: Response): Promise<AuthRefreshDto> {
    const refreshToken = getRequiredCookie(request, REFRESH_COOKIE_NAME);
    const session = await this.sessionService.validateSessionByRefreshToken(refreshToken);
    const { refreshToken: nextRefreshToken } = await this.sessionService.rotateRefreshToken(
      session.id,
      getSessionContext(request)
    );
    const accessToken = await this.tokenService.signAccessToken({
      sub: session.userId,
      sid: session.id
    });

    setRefreshTokenCookie(
      response,
      nextRefreshToken,
      this.cookieScope,
      this.tokenService.getRefreshTokenMaxAge()
    );

    return authMapper.toRefreshDTO({
      accessToken,
      tokenType: ACCESS_TOKEN_TYPE,
      expiresIn: this.tokenService.getAccessTokenExpiresInSeconds()
    });
  }

  async getAuthMe(request: AuthRequest): Promise<AuthMeDto> {
    const refreshToken = getRequiredCookie(request, REFRESH_COOKIE_NAME);
    const session = await this.sessionService.validateSessionByRefreshToken(refreshToken);

    return buildAuthMeResponse(session);
  }

  async logout(request: AuthRequest, response: Response): Promise<void> {
    const refreshToken = getCookie(request, REFRESH_COOKIE_NAME);

    if (refreshToken) {
      await this.sessionService.revokeSessionByRefreshToken(refreshToken);
    }

    clearRefreshTokenCookie(response, this.cookieScope);
  }
}
