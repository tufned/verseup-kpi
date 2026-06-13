import type { OfferingDto, PublicUserDto, TestimonialDto, UserDto } from "@verseup/core";
import type { IconSvgElement } from "~/shared/ui/components/icon";

export type PublicUser = PublicUserDto;

export interface PublicProfileResponse {
  user: PublicUser;
  offerings: OfferingDto[];
  testimonials: TestimonialDto[];
}

export type SocialFieldKey = "telegram" | "instagram" | "tiktok" | "whatsapp" | "threads";

export interface SocialFieldDefinition {
  key: SocialFieldKey;
  label: string;
  placeholder: string;
  icon: IconSvgElement;
}

export interface SocialLink {
  key: SocialFieldKey;
  label: string;
  value: string;
  href: string;
  icon: IconSvgElement;
}

export interface PublicProfileFormValues {
  displayName: string;
  bio: string;
  publicSlug: string;
  telegram: string;
  instagram: string;
  whatsapp: string;
  threads: string;
  tiktok: string;
  avatarUrl: string | null;
}

export type SocialSource = Pick<
  UserDto,
  "telegram" | "instagram" | "tiktok" | "whatsapp" | "threads"
>;
