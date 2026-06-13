import ROUTES from "~/shared/config/app/routes.config";

export function buildClientPageUrl(token: string): string {
  const path = ROUTES.clientPage.replace("$clientToken", encodeURIComponent(token));

  if (typeof window === "undefined") {
    return path;
  }

  return new URL(path, window.location.origin).toString();
}

export function stripLeadingAt(value: string): string {
  return value.replace(/^@/, "");
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}
