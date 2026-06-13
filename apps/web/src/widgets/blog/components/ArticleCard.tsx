import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Locale } from "~/shared/config/constants/locales";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import ROUTES from "~/shared/config/app/routes.config";
import { getArticleTranslation, type BlogArticle } from "~/entities/blog";
import { getCategoryLabel } from "../category-label";

interface ArticleCardProps {
  article: BlogArticle;
  locale: Locale;
  index: number;
}

export function ArticleCard({ article, locale, index }: ArticleCardProps) {
  const t = getArticleTranslation(article, locale);

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{
        type: "spring",
        visualDuration: 0.55,
        bounce: 0.18,
        delay: index * 0.06
      }}
      className="h-full"
    >
      <Link
        to={localizeHref(ROUTES.blog.article)}
        params={{ slug: article.slug }}
        className="group relative flex h-full flex-col gap-4 rounded-3xl border border-[color-mix(in_oklab,var(--primary)_8%,transparent)] bg-background p-[1.6rem] pb-[1.4rem] no-underline transition-[transform,border-color,box-shadow] duration-350 ease-[cubic-bezier(0.05,0.7,0.1,1)] [corner-shape:superellipse(1.25)] hover:-translate-y-1 hover:border-[color-mix(in_oklab,var(--primary)_18%,transparent)] hover:shadow-[0_24px_50px_-28px_color-mix(in_oklab,var(--primary)_35%,transparent),0_2px_6px_-4px_color-mix(in_oklab,var(--primary)_18%,transparent)]"
      >
        <div className="relative aspect-16/10 overflow-hidden rounded-[1.1rem] border border-[color-mix(in_oklab,var(--primary)_6%,transparent)] bg-background-secondary [corner-shape:superellipse(1.25)] after:pointer-events-none after:absolute after:inset-0 after:bg-[linear-gradient(to_top,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_52%)] after:content-['']">
          <img
            src={article.coverImage.src}
            alt={article.coverImage.alt}
            className="size-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.05,0.7,0.1,1)] group-hover:scale-[1.045]"
          />
        </div>

        <div className="flex flex-col gap-3 flex-1">
          <span className="blog-eyebrow">{getCategoryLabel(article.category)}</span>
          <h3 className="text-[clamp(1.4rem,2.4vw,1.8rem)] leading-[1.1] font-semibold text-primary">
            {t.title}
          </h3>
          <p className="text-text-secondary text-[0.95rem] leading-snug">{t.excerpt}</p>
        </div>

        <div className="flex items-center justify-between mt-1 pt-3 border-t border-border/60">
          <div className="inline-flex min-w-0 items-center gap-[0.65rem] text-[0.85rem] font-semibold text-primary">
            <img
              src={article.author.avatar}
              alt={article.author.name}
              className="size-8 shrink-0 rounded-full border border-[color-mix(in_oklab,var(--primary)_10%,transparent)] bg-background-secondary"
            />
            <span>{article.author.name}</span>
          </div>
          <span className="blog-arrow-link" aria-hidden>
            <span className="group-hover:translate-x-1">→</span>
          </span>
        </div>
      </Link>
    </motion.article>
  );
}
