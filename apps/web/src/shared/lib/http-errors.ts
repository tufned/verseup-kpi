import axios from "axios";

export function getResponseStatus(error: unknown): number | null {
  if (axios.isAxiosError(error)) {
    return error.response?.status ?? null;
  }

  if (typeof error !== "object" || error === null) {
    return null;
  }

  const { status, statusCode } = error as { status?: unknown; statusCode?: unknown };

  if (typeof status === "number") {
    return status;
  }

  return typeof statusCode === "number" ? statusCode : null;
}

export function isUnauthorizedError(error: unknown): boolean {
  return getResponseStatus(error) === 401;
}

export function isAppAccessRequiredError(error: unknown): boolean {
  return getResponseStatus(error) === 402;
}

export function getErrorPayload(error: unknown): unknown {
  if (axios.isAxiosError(error)) {
    return error.response?.data ?? error;
  }

  return error;
}
