import { motion } from "motion/react";
import { Locale } from "~/shared/config/constants/locales";
import { AccentHeadline } from "~/shared/ui/components/accent-headline";
import { m } from "~/paraglide/messages";

interface BlogHeroProps {
  locale: Locale;
  articleCount: number;
}

export function BlogHero({ locale, articleCount }: BlogHeroProps) {
  const today = new Intl.DateTimeFormat(locale === Locale.UK ? "uk-UA" : "en-US", {
    year: "numeric",
    month: "long"
  }).format(new Date());

  return (
    <header className="relative pt-36 md:pt-44 pb-14 md:pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-12 lg:px-16">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.08 } }
          }}
          className="flex flex-col gap-8"
        >
          <motion.div
            variants={{
              hidden: { opacity: 0, y: 20 },
              visible: { opacity: 1, y: 0 }
            }}
            transition={{ type: "spring", visualDuration: 0.5, bounce: 0.2 }}
            className="flex flex-wrap items-center justify-between gap-4 text-text-secondary"
          >
            <span className="blog-eyebrow">{m.blog_index_eyebrow()}</span>
            <span className="blog-meta">
              <span>{today}</span>
              <span className="blog-meta-dot" aria-hidden />
              <span>
                {m.blog_index_essays_count({
                  count: articleCount.toString().padStart(2, "0")
                })}
              </span>
            </span>
          </motion.div>

          <motion.h1
            variants={{
              hidden: { opacity: 0, y: 24 },
              visible: { opacity: 1, y: 0 }
            }}
            transition={{ type: "spring", visualDuration: 0.55, bounce: 0.18 }}
            className="blog-headline max-w-5xl text-[clamp(2.8rem,7.4vw,5.5rem)]"
          >
            <AccentHeadline text={m.blog_index_headline()} />
          </motion.h1>

          <motion.p
            variants={{
              hidden: { opacity: 0, y: 16 },
              visible: { opacity: 1, y: 0 }
            }}
            transition={{ type: "spring", visualDuration: 0.5, bounce: 0.2 }}
            className="text-lg md:text-xl text-text-secondary leading-snug max-w-2xl"
          >
            {m.blog_index_subheadline()}
          </motion.p>
        </motion.div>
      </div>
    </header>
  );
}
