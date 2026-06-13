import { Locale } from "~/shared/config/constants/locales";

export type BlogBlock =
  | { type: "p"; text: string }
  | { type: "lead"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "quote"; text: string; cite?: string }
  | { type: "callout"; title?: string; text: string };

export type BlogCategory = "business" | "craft" | "growth" | "product";

export interface BlogTranslation {
  title: string;
  excerpt: string;
  description: string;
  body: BlogBlock[];
  keywords: string[];
}

export interface BlogAuthor {
  name: string;
  avatar: string;
}

export interface BlogCoverImage {
  src: string;
  alt: string;
}

export interface BlogArticle {
  slug: string;
  category: BlogCategory;
  publishedAt: string;
  updatedAt?: string;
  readingMinutes: number;
  author: BlogAuthor;
  coverImage: BlogCoverImage;
  accent: "teal" | "blue" | "amber" | "rose";
  translations: Record<Locale, BlogTranslation>;
}
