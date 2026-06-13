import { useMemo, useState } from "react";
import { Locale } from "~/shared/config/constants/locales";
import { BLOG_ARTICLES, type BlogCategory } from "~/entities/blog";
import { m } from "~/paraglide/messages";
import { BlogHero } from "./components/BlogHero";
import { CategoryPills } from "./components/CategoryPills";
import { ArticleCard } from "./components/ArticleCard";
import { NewsletterCTA } from "./components/NewsletterCTA";

interface BlogIndexPageProps {
  locale: Locale;
}

type FilterValue = BlogCategory | "all";

export function BlogIndexPage({ locale }: BlogIndexPageProps) {
  const [filter, setFilter] = useState<FilterValue>("all");

  const availableCategories = useMemo(() => {
    const seen = new Set<BlogCategory>();
    BLOG_ARTICLES.forEach((article) => seen.add(article.category));
    return Array.from(seen);
  }, []);

  const filtered = useMemo(() => {
    if (filter === "all") return BLOG_ARTICLES;
    return BLOG_ARTICLES.filter((article) => article.category === filter);
  }, [filter]);

  return (
    <div className="relative">
      <BlogHero locale={locale} articleCount={BLOG_ARTICLES.length} />

      <section className="mx-auto max-w-7xl px-4 sm:px-12 lg:px-16 mt-16 md:mt-24">
        <div className="flex flex-col gap-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="blog-headline text-[clamp(1.8rem,3.5vw,2.6rem)]">
              {m.blog_index_eyebrow()}
            </h2>
            <CategoryPills available={availableCategories} active={filter} onChange={setFilter} />
          </div>

          <div className="blog-divider-rule" />

          {filtered.length === 0 ? (
            <p className="text-text-secondary py-16 text-center">{m.blog_index_empty_state()}</p>
          ) : (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((article, index) => (
                <ArticleCard key={article.slug} article={article} locale={locale} index={index} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-12 lg:px-16 mt-24 md:mt-32 mb-24">
        <NewsletterCTA />
      </section>
    </div>
  );
}
