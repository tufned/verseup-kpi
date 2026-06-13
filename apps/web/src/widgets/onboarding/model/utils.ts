import type { UserDto } from "@verseup/core";
import type { SocialValues } from "./types";

export function getSocialValues(profile: UserDto): SocialValues {
  return {
    telegram: profile.telegram ?? "",
    instagram: profile.instagram ?? "",
    tiktok: profile.tiktok ?? "",
    whatsapp: profile.whatsapp ?? "",
    threads: profile.threads ?? ""
  };
}

export function parseCancellationPolicyHours(value: string): number | null {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return null;
  }

  const parsedValue = Number(trimmedValue);

  if (!Number.isInteger(parsedValue) || parsedValue < 0) {
    throw new Error("Cancellation policy must be a non-negative whole number");
  }

  return parsedValue;
}
