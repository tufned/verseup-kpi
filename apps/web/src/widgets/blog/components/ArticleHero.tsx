import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Locale } from "~/shared/config/constants/locales";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import ROUTES from "~/shared/config/app/routes.config";
import { AccentHeadline } from "~/shared/ui/components/accent-headline";
import { type BlogArticle, type BlogTranslation } from "~/entities/blog";
import { m } from "~/paraglide/messages";
import { getCategoryLabel } from "../category-label";
import { formatBlogDate } from "../utils";
import { ArticleMeta } from "./ArticleMeta";

interface ArticleHeroProps {
  article: BlogArticle;
  translation: BlogTranslation;
  locale: Locale;
}

export function ArticleHero({ article, translation, locale }: ArticleHeroProps) {
  return (
    <header className="relative pt-36 md:pt-44 pb-10 md:pb-14">
      <div className="mx-auto max-w-3xl px-4 sm:px-12 lg:px-16">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.07 } } }}
          className="flex flex-col gap-8"
        >
          <motion.div
            variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
            className="flex items-center justify-between gap-4"
          >
            <Link
              to={localizeHref(ROUTES.blog.index)}
              className="blog-arrow-link text-text-secondary hover:text-primary text-sm"
            >
              <span aria-hidden>←</span>
              <span>{m.blog_article_back_to_blog()}</span>
            </Link>
            <span className="blog-pill" data-active="false">
              {getCategoryLabel(article.category)}
            </span>
          </motion.div>

          <motion.h1
            variants={{ hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } }}
            transition={{ type: "spring", visualDuration: 0.55, bounce: 0.18 }}
            className="blog-headline text-[clamp(2.4rem,6vw,4.4rem)]"
          >
            <AccentHeadline text={translation.title} />
          </motion.h1>

          <motion.p
            variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}
            className="text-xl md:text-2xl text-text-secondary leading-snug"
          >
            {translation.excerpt}
          </motion.p>

          <motion.div
            variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
            className="flex items-center justify-between gap-4 pt-4 mt-2"
          >
            <div className="flex items-center gap-3">
              <img
                src={article.author.avatar}
                alt={article.author.name}
                className="blog-author-avatar"
              />
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-semibold text-primary">{article.author.name}</span>
                <ArticleMeta
                  items={[
                    m.blog_article_published_meta({
                      date: formatBlogDate(article.publishedAt, locale)
                    }),
                    m.blog_article_min_read({ minutes: article.readingMinutes })
                  ]}
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      <div className="mx-auto max-w-3xl px-4 sm:px-12 lg:px-16 mt-12">
        <div className="blog-divider-rule" />
      </div>
    </header>
  );
}
