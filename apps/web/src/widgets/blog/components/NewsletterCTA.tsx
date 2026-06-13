import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import ROUTES from "~/shared/config/app/routes.config";
import { Button } from "~/shared/ui/components/button";
import { AccentHeadline } from "~/shared/ui/components/accent-headline";
import { m } from "~/paraglide/messages";

export function NewsletterCTA() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ type: "spring", visualDuration: 0.55, bounce: 0.18 }}
      className="blog-cta-strip"
    >
      <div className="blog-grain" aria-hidden />
      <div className="relative grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
        <div className="flex flex-col gap-4">
          <h3 className="blog-headline text-[clamp(2rem,4vw,3rem)]">
            <AccentHeadline text={m.blog_article_cta_headline()} />
          </h3>
        </div>
        <div className="flex flex-col gap-3 md:items-end">
          <Button asChild size="lg" className="h-12 rounded-full px-6">
            <Link to={localizeHref(ROUTES.signup)}>{m.blog_index_newsletter_cta()}</Link>
          </Button>
          <p className="text-sm text-text-secondary md:text-right">
            {m.blog_index_newsletter_trust()}
          </p>
        </div>
      </div>
    </motion.section>
  );
}
