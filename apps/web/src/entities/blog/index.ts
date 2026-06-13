import { Locale } from "~/shared/config/constants/locales";
import { burnoutArticle } from "./content/burnout";
import { cancellationArticle } from "./content/cancellation";
import type { BlogArticle, BlogCategory } from "./types";

export type { BlogArticle, BlogBlock, BlogCategory, BlogTranslation } from "./types";

export const BLOG_ARTICLES: BlogArticle[] = [burnoutArticle, cancellationArticle].sort((a, b) =>
  a.publishedAt < b.publishedAt ? 1 : -1
);

export const getArticleBySlug = (slug: string): BlogArticle | undefined =>
  BLOG_ARTICLES.find((article) => article.slug === slug);

export const getRelatedArticles = (slug: string, take = 2): BlogArticle[] =>
  BLOG_ARTICLES.filter((article) => article.slug !== slug).slice(0, take);

export const getArticlesByCategory = (category: BlogCategory | "all"): BlogArticle[] =>
  category === "all"
    ? BLOG_ARTICLES
    : BLOG_ARTICLES.filter((article) => article.category === category);

export const getArticleTranslation = (article: BlogArticle, locale: Locale) =>
  article.translations[locale] ?? article.translations[Locale.EN];

export const BLOG_CATEGORIES: BlogCategory[] = ["business", "craft", "growth", "product"];
