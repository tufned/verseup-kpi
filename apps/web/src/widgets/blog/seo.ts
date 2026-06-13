import { Locale, LOCALES } from "~/shared/config/constants/locales";
import { SITE_URL } from "~/shared/config/constants/seo";
import { baseLocale } from "~/paraglide/runtime";
import { m } from "~/paraglide/messages";
import { getArticleTranslation, type BlogArticle, BLOG_ARTICLES } from "~/entities/blog";
import { formatBlogDate } from "./utils";

export const resolveLocale = (raw: string | undefined): Locale => {
  if (raw && (LOCALES as readonly string[]).includes(raw)) return raw as Locale;
  return baseLocale as Locale;
};

const localePrefix = (locale: Locale) => (locale === (baseLocale as Locale) ? "" : `/${locale}`);

export const buildBlogIndexUrl = (locale: Locale) => `${SITE_URL}${localePrefix(locale)}/blog`;

export const buildBlogArticleUrl = (locale: Locale, slug: string) =>
  `${SITE_URL}${localePrefix(locale)}/blog/${slug}`;

const localeBcp47 = (locale: Locale) => (locale === Locale.UK ? "uk-UA" : "en-US");

const hreflangAlternates = (slug: string | null) =>
  LOCALES.map((locale) => ({
    rel: "alternate" as const,
    hrefLang: localeBcp47(locale),
    href: slug ? buildBlogArticleUrl(locale, slug) : buildBlogIndexUrl(locale)
  })).concat([
    {
      rel: "alternate" as const,
      hrefLang: "x-default",
      href: slug
        ? buildBlogArticleUrl(baseLocale as Locale, slug)
        : buildBlogIndexUrl(baseLocale as Locale)
    }
  ]);

export const buildBlogIndexHead = (locale: Locale) => {
  const canonical = buildBlogIndexUrl(locale);
  const title = m.blog_seo_index_title({}, { locale });
  const description = m.blog_index_subheadline({}, { locale });
  const ogImage = `${SITE_URL}/images/og-image-2.png`;

  const itemList = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: title,
    description,
    url: canonical,
    inLanguage: localeBcp47(locale),
    blogPost: BLOG_ARTICLES.map((article) => {
      const t = getArticleTranslation(article, locale);
      return {
        "@type": "BlogPosting",
        headline: t.title,
        description: t.excerpt,
        datePublished: article.publishedAt,
        dateModified: article.updatedAt ?? article.publishedAt,
        author: { "@type": "Organization", name: "VerseUp" },
        url: buildBlogArticleUrl(locale, article.slug),
        keywords: t.keywords.join(", "),
        inLanguage: localeBcp47(locale)
      };
    })
  };

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index,follow,max-image-preview:large" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { property: "og:image", content: ogImage },
      { property: "og:locale", content: localeBcp47(locale) },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: ogImage }
    ],
    links: [{ rel: "canonical", href: canonical }, ...hreflangAlternates(null)],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(itemList)
      }
    ]
  };
};

export const buildBlogArticleHead = (locale: Locale, article: BlogArticle) => {
  const t = getArticleTranslation(article, locale);
  const canonical = buildBlogArticleUrl(locale, article.slug);
  const ogImage = `${SITE_URL}/images/og-image-2.png`;
  const indexLabel = m.blog_seo_breadcrumb_journal({}, { locale });
  const readingTimeLabel = m.blog_article_reading_time_label({}, { locale });
  const publishedLabel = m.blog_article_published_label({}, { locale });
  const minReadFormatted = m.blog_article_min_read({ minutes: article.readingMinutes }, { locale });

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: t.title,
    description: t.description,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt ?? article.publishedAt,
    inLanguage: localeBcp47(locale),
    keywords: t.keywords.join(", "),
    articleSection: article.category,
    wordCount: t.body
      .map((block) => {
        if ("text" in block && typeof block.text === "string") return block.text.length;
        if ("items" in block) return block.items.join(" ").length;
        return 0;
      })
      .reduce((acc, n) => acc + n, 0),
    author: {
      "@type": "Organization",
      name: article.author.name,
      url: SITE_URL
    },
    publisher: {
      "@type": "Organization",
      name: "VerseUp",
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/icons/favicon.svg`
      }
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonical
    },
    image: ogImage,
    url: canonical
  };

  const breadcrumbsJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: indexLabel,
        item: buildBlogIndexUrl(locale)
      },
      {
        "@type": "ListItem",
        position: 2,
        name: t.title,
        item: canonical
      }
    ]
  };

  return {
    meta: [
      { title: `${t.title} — VerseUp` },
      { name: "description", content: t.description },
      { name: "keywords", content: t.keywords.join(", ") },
      { name: "author", content: article.author.name },
      { name: "robots", content: "index,follow,max-image-preview:large" },
      { property: "og:type", content: "article" },
      { property: "og:title", content: t.title },
      { property: "og:description", content: t.description },
      { property: "og:url", content: canonical },
      { property: "og:image", content: ogImage },
      { property: "og:locale", content: localeBcp47(locale) },
      { property: "article:published_time", content: article.publishedAt },
      {
        property: "article:modified_time",
        content: article.updatedAt ?? article.publishedAt
      },
      { property: "article:section", content: article.category },
      { property: "article:author", content: article.author.name },
      { property: "article:tag", content: t.keywords.join(", ") },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: t.title },
      { name: "twitter:description", content: t.description },
      { name: "twitter:image", content: ogImage },
      { name: "twitter:label1", content: readingTimeLabel },
      { name: "twitter:data1", content: minReadFormatted },
      { name: "twitter:label2", content: publishedLabel },
      { name: "twitter:data2", content: formatBlogDate(article.publishedAt, locale) }
    ],
    links: [{ rel: "canonical", href: canonical }, ...hreflangAlternates(article.slug)],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(articleJsonLd)
      },
      {
        type: "application/ld+json",
        children: JSON.stringify(breadcrumbsJsonLd)
      }
    ]
  };
};
