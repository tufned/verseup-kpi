import { Locale } from "~/shared/config/constants/locales";
import { getArticleTranslation, getRelatedArticles, type BlogArticle } from "~/entities/blog";
import { ArticleHero } from "./components/ArticleHero";
import { ArticleBody } from "./components/ArticleBody";
import { ArticleFooter } from "./components/ArticleFooter";
import { TableOfContents } from "./components/TableOfContents";

interface BlogArticlePageProps {
  article: BlogArticle;
  locale: Locale;
}

export function BlogArticlePage({ article, locale }: BlogArticlePageProps) {
  const translation = getArticleTranslation(article, locale);
  const related = getRelatedArticles(article.slug);

  return (
    <article className="relative">
      <ArticleHero article={article} translation={translation} locale={locale} />

      <div className="mx-auto max-w-5xl px-4 sm:px-12 lg:px-16 mb-14 md:mb-20">
        <figure className="relative m-0 aspect-video overflow-hidden rounded-3xl border border-[color-mix(in_oklab,var(--primary)_8%,transparent)] bg-background-secondary [corner-shape:superellipse(1.25)] after:pointer-events-none after:absolute after:inset-0 after:bg-[linear-gradient(to_top,color-mix(in_oklab,var(--primary)_16%,transparent),transparent_58%)] after:content-['']">
          <img
            src={article.coverImage.src}
            alt={article.coverImage.alt}
            className="size-full object-cover"
          />
        </figure>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-12 lg:px-16">
        <div className="grid gap-10 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-16">
          <TableOfContents blocks={translation.body} />
          <div className="max-w-2xl mx-auto lg:mx-0">
            <ArticleBody blocks={translation.body} />
          </div>
        </div>
      </div>

      <ArticleFooter
        article={article}
        translation={translation}
        related={related}
        locale={locale}
      />
    </article>
  );
}
