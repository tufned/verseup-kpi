import { Locale } from "~/shared/config/constants/locales";
import type { BlogArticle, BlogTranslation } from "../types";
import cancellationEn from "../../../../messages/blog-articles/cancellation/en.json";
import cancellationUk from "../../../../messages/blog-articles/cancellation/uk.json";
import { createBlogAuthorAvatar } from "./avatars";

const translations = {
  [Locale.EN]: cancellationEn as BlogTranslation,
  [Locale.UK]: cancellationUk as BlogTranslation
} satisfies Record<Locale, BlogTranslation>;

export const cancellationArticle: BlogArticle = {
  slug: "cancellation-policy-without-the-conversation",
  category: "business",
  publishedAt: "2026-02-18",
  readingMinutes: 5,
  accent: "amber",
  author: {
    name: "Denys Funderat",
    avatar: createBlogAuthorAvatar("qwertydevsdshtkfcuyi")
  },
  coverImage: {
    src: "/images/features/late-cancellation.webp",
    alt: "Tutor cancellation policy interface with late cancellation controls"
  },
  translations
};
