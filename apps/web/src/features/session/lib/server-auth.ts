import { authMeDtoSchema, type AuthMeDto } from "@verseup/core";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { buildApiUrl } from "~/shared/lib/http-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";

interface ServerAuthOptions {
  failOpen?: boolean;
}

const OPTIONAL_AUTH_TIMEOUT_MS = 800;

async function readServerAuthMe(options: ServerAuthOptions = {}): Promise<AuthMeDto | null> {
  const cookie = getRequestHeader("cookie");
  const signal = options.failOpen ? AbortSignal.timeout(OPTIONAL_AUTH_TIMEOUT_MS) : undefined;

  if (!cookie) {
    return null;
  }

  try {
    const response = await fetch(buildApiUrl(API_ROUTES.auth.me), {
      method: "GET",
      headers: {
        cookie,
        accept: "application/json"
      },
      cache: "no-store",
      signal
    });

    if (response.status === 401 || response.status === 403) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Failed to fetch auth state: ${response.status}`);
    }

    return authMeDtoSchema.parse(await response.json());
  } catch (error) {
    if (options.failOpen) {
      return null;
    }

    throw error;
  }
}

export const getServerAuthMe = createServerFn({ method: "GET" }).handler(
  async (): Promise<AuthMeDto | null> => {
    return readServerAuthMe();
  }
);

export const getOptionalServerAuthMe = createServerFn({ method: "GET" }).handler(
  async (): Promise<AuthMeDto | null> => {
    return readServerAuthMe({ failOpen: true });
  }
);
