import {
  InstagramIcon,
  TelegramIcon,
  ThreadsIcon,
  TiktokIcon,
  WhatsappIcon
} from "@hugeicons/core-free-icons";
import type { UserDto } from "@verseup/core";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import type {
  PublicProfileFormValues,
  SocialFieldDefinition,
  SocialFieldKey,
  SocialLink,
  SocialSource
} from "../types/user.types";

export const DEFAULT_AVATAR_URL = "/images/DSC06719_compressed_square.jpg";

export function getSocialFields(): readonly SocialFieldDefinition[] {
  return [
    {
      key: "telegram",
      label: m.social_telegram(),
      placeholder: m.social_placeholder_handle(),
      icon: TelegramIcon
    },
    {
      key: "instagram",
      label: m.social_instagram(),
      placeholder: m.social_placeholder_handle(),
      icon: InstagramIcon
    },
    {
      key: "tiktok",
      label: m.social_tiktok(),
      placeholder: m.social_placeholder_handle(),
      icon: TiktokIcon
    },
    {
      key: "whatsapp",
      label: m.social_whatsapp(),
      placeholder: m.social_placeholder_phone(),
      icon: WhatsappIcon
    },
    {
      key: "threads",
      label: m.social_threads(),
      placeholder: m.social_placeholder_handle(),
      icon: ThreadsIcon
    }
  ] as const;
}

export function normalizePublicSlug(value: string): string {
  const normalized = value
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || "user";
}

export function normalizeOptionalString(value: string): string | null {
  const normalizedValue = value.trim();

  return normalizedValue.length > 0 ? normalizedValue : null;
}

export function getPublicPath(publicSlug: string): string {
  return ROUTES.profile.index.replace(
    "$publicSlug",
    encodeURIComponent(normalizePublicSlug(publicSlug))
  );
}

export function getAvatarUrl(avatarUrl?: string | null): string {
  return avatarUrl || DEFAULT_AVATAR_URL;
}

function normalizeSocialHandle(value: string): string {
  return value.trim().replace(/^@/, "");
}

function buildSocialHref(key: SocialFieldKey, value: string): string {
  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }

  switch (key) {
    case "telegram":
      return `https://t.me/${normalizeSocialHandle(value)}`;
    case "instagram":
      return `https://instagram.com/${normalizeSocialHandle(value)}`;
    case "tiktok":
      return `https://tiktok.com/@${normalizeSocialHandle(value)}`;
    case "threads":
      return `https://threads.net/@${normalizeSocialHandle(value)}`;
    case "whatsapp":
      return `https://wa.me/${value.replace(/\D/g, "")}`;
  }
}

export function getSocialLinks(profile: SocialSource): SocialLink[] {
  return getSocialFields().flatMap((field) => {
    const value = profile[field.key]?.trim();

    if (!value) {
      return [];
    }

    return [
      {
        ...field,
        value,
        href: buildSocialHref(field.key, value)
      }
    ];
  });
}

export function createPublicProfileFormValues(profile: UserDto): PublicProfileFormValues {
  return {
    displayName: profile.displayName,
    bio: profile.bio ?? "",
    publicSlug: profile.publicSlug,
    telegram: profile.telegram ?? "",
    instagram: profile.instagram ?? "",
    whatsapp: profile.whatsapp ?? "",
    threads: profile.threads ?? "",
    tiktok: profile.tiktok ?? "",
    avatarUrl: profile.avatarUrl
  };
}
