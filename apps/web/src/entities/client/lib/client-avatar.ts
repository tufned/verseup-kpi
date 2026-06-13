import { createAvatar } from "@dicebear/core";
import { notionists } from "@dicebear/collection";

function getClientAvatarBackgroundColors(): string[] | undefined {
  if (typeof document === "undefined") {
    return undefined;
  }

  const rawValue = getComputedStyle(document.documentElement)
    .getPropertyValue("--client-avatar-background-colors")
    .trim();

  if (!rawValue) {
    return undefined;
  }

  const colors = rawValue
    .split(",")
    .map((color) => color.trim().replace(/^#/, ""))
    .filter(Boolean);

  return colors.length > 0 ? colors : undefined;
}

function createClientAvatarDataUri(seed: string, useDesignBackgroundColors: boolean): string {
  return createAvatar(notionists, {
    seed,
    radius: 50,
    backgroundColor: useDesignBackgroundColors ? getClientAvatarBackgroundColors() : undefined
  }).toDataUri();
}

function randomSeed(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function generateClientAvatar(seed: string): string {
  return createClientAvatarDataUri(seed, false);
}

export function generateRandomClientAvatar(): string {
  return createClientAvatarDataUri(randomSeed(), true);
}
