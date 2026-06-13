import { Locale } from "~/shared/config/constants/locales";
import type { BlogArticle, BlogTranslation } from "../types";
import burnoutEn from "../../../../messages/blog-articles/burnout/en.json";
import burnoutUk from "../../../../messages/blog-articles/burnout/uk.json";
import { createBlogAuthorAvatar } from "./avatars";

const translations = {
  [Locale.EN]: burnoutEn as BlogTranslation,
  [Locale.UK]: burnoutUk as BlogTranslation
} satisfies Record<Locale, BlogTranslation>;

export const burnoutArticle: BlogArticle = {
  slug: "automation-or-burnout",
  category: "business",
  publishedAt: "2026-04-29",
  readingMinutes: 7,
  accent: "teal",
  author: {
    name: "Pavlo Parafilo",
    avatar: createBlogAuthorAvatar("Pavlo Parafilo")
  },
  coverImage: {
    src: "/images/spreadsheet-chaos.svg",
    alt: "Chaotic spreadsheet with overdue balances and tutor admin notes"
  },
  translations
};
