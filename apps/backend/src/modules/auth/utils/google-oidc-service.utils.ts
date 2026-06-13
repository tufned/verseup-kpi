import type { GoogleIdentity } from "@verseup/core";

interface GoogleClaims {
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  picture?: unknown;
  sub: string;
}

export function mapGoogleClaimsToIdentity(claims: GoogleClaims): GoogleIdentity {
  return {
    sub: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    emailVerified: claims.email_verified === true,
    name: typeof claims.name === "string" ? claims.name : null,
    picture: typeof claims.picture === "string" ? claims.picture : null
  };
}
