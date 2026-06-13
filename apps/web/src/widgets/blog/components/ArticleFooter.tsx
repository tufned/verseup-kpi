import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Locale } from "~/shared/config/constants/locales";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import ROUTES from "~/shared/config/app/routes.config";
import { Button } from "~/shared/ui/components/button";
import { AccentHeadline } from "~/shared/ui/components/accent-headline";
import { type BlogArticle, type BlogTranslation } from "~/entities/blog";
import { m } from "~/paraglide/messages";
import { formatBlogDate } from "../utils";
import { ArticleMeta } from "./ArticleMeta";
import { ArticleCard } from "./ArticleCard";

interface ArticleFooterProps {
  article: BlogArticle;
  translation: BlogTranslation;
  related: BlogArticle[];
  locale: Locale;
}

export function ArticleFooter({ article, translation, related, locale }: ArticleFooterProps) {
  return (
    <footer className="pb-24">
      <div className="flex flex-wrap items-center gap-2 mt-12 mx-auto max-w-3xl px-4 sm:px-12 lg:px-16">
        {translation.keywords.slice(0, 5).map((keyword) => (
          <span key={keyword} className="blog-pill" data-active="false">
            #{keyword.replace(/\s+/g, "-")}
          </span>
        ))}
      </div>

      <div className="blog-divider-rule mt-10 mx-auto max-w-3xl px-4 sm:px-12 lg:px-16" />

      <div className="grid gap-6 mt-10 md:grid-cols-[auto_1fr] items-center mx-auto max-w-3xl px-4 sm:px-12 lg:px-16">
        <img
          src={article.author.avatar}
          alt={article.author.name}
          className="blog-author-avatar blog-author-avatar--lg"
        />
        <div className="flex flex-col gap-1">
          <span className="text-base font-semibold text-primary">{article.author.name}</span>
          <ArticleMeta
            items={[
              m.blog_article_published_meta({
                date: formatBlogDate(article.publishedAt, locale)
              }),
              article.updatedAt
                ? m.blog_article_updated_meta({
                    date: formatBlogDate(article.updatedAt, locale)
                  })
                : null
            ]}
          />
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20 mx-auto max-w-3xl px-4 sm:px-12 lg:px-16">
          <div className="flex items-end justify-between mb-8">
            <h3 className="blog-headline text-[clamp(1.6rem,3vw,2.2rem)]">
              {m.blog_article_continue_reading()}
            </h3>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {related.map((next, index) => (
              <ArticleCard key={next.slug} article={next} locale={locale} index={index} />
            ))}
          </div>
        </section>
      )}

      <div className="px-4 sm:px-12 lg:px-16">
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ type: "spring", visualDuration: 0.55, bounce: 0.18 }}
          className="blog-cta-strip mt-30 max-w-5xl mx-auto"
        >
          <div className="blog-grain" aria-hidden />
          <div className="relative grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
            <div className="flex flex-col gap-3">
              <h3 className="blog-headline text-[clamp(1.8rem,3.5vw,2.6rem)]">
                <AccentHeadline text={m.blog_article_cta_headline()} />
              </h3>
            </div>
            <div className="flex flex-col gap-3 md:items-end">
              <Button asChild size="lg" className="h-12 rounded-full px-6">
                <Link to={localizeHref(ROUTES.signup)}>{m.blog_article_cta_button()}</Link>
              </Button>
              <p className="text-sm text-text-secondary md:text-right">
                {m.blog_article_cta_trust()}
              </p>
            </div>
          </div>
        </motion.section>
      </div>
    </footer>
  );
}
