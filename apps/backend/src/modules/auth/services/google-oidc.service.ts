import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { googleIdentitySchema, type GoogleIdentity } from "@verseup/core";
import { Client, Issuer, generators } from "openid-client";
import { GOOGLE_ISSUER_URL, GOOGLE_SCOPE } from "../auth.constants";
import { mapGoogleClaimsToIdentity } from "../utils/google-oidc-service.utils";

interface GoogleAuthorizationParams {
  redirectUri: string;
  state: string;
  nonce: string;
  codeVerifier: string;
  loginHint?: string | null;
  prompt?: string;
}

interface GoogleCallbackParams extends GoogleAuthorizationParams {
  callbackUrl: URL;
}

@Injectable()
export class GoogleOidcService {
  private readonly clientId: string;
  private readonly clientSecret: string;
  private issuerPromise?: Promise<Issuer<Client>>;

  constructor(configService: ConfigService) {
    this.clientId = configService.get<string>("googleClientId") ?? "";
    this.clientSecret = configService.get<string>("googleClientSecret") ?? "";
  }

  generateAuthorizationContext() {
    return {
      state: generators.state(),
      nonce: generators.nonce(),
      codeVerifier: generators.codeVerifier()
    };
  }

  async buildAuthorizationUrl(params: GoogleAuthorizationParams): Promise<string> {
    const client = await this.getClient(params.redirectUri);

    return client.authorizationUrl({
      redirect_uri: params.redirectUri,
      scope: GOOGLE_SCOPE,
      response_type: "code",
      state: params.state,
      nonce: params.nonce,
      code_challenge: generators.codeChallenge(params.codeVerifier),
      code_challenge_method: "S256",
      ...(params.loginHint ? { login_hint: params.loginHint } : {}),
      ...(params.prompt ? { prompt: params.prompt } : {})
    });
  }

  async exchangeCodeForIdentity(params: GoogleCallbackParams): Promise<GoogleIdentity> {
    const client = await this.getClient(params.redirectUri);
    const callbackParams = Object.fromEntries(params.callbackUrl.searchParams.entries());
    const tokenSet = await client.callback(params.redirectUri, callbackParams, {
      state: params.state,
      nonce: params.nonce,
      code_verifier: params.codeVerifier
    });

    return googleIdentitySchema.parse(mapGoogleClaimsToIdentity(tokenSet.claims()));
  }

  private async getClient(redirectUri: string): Promise<Client> {
    this.issuerPromise ??= Issuer.discover(GOOGLE_ISSUER_URL);
    const issuer = await this.issuerPromise;

    return new issuer.Client({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      redirect_uris: [redirectUri],
      response_types: ["code"]
    });
  }
}
