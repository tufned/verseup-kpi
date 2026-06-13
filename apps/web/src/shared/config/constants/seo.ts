import { m } from "~/paraglide/messages";
import ROUTES from "../app/routes.config";

export const SEO = {
  title: "VerseUp | Payment Reminders & Scheduling for Independent Professionals",
  description:
    "VerseUp helps independent professionals running online services manage reschedules, client balances, cancellation rules, and payment reminders in one place. Start a free 7-day trial.",
  ogImage: "/images/og-image-2.png"
};

export const getNavLinks = () => [
  { label: m.nav_pricing(), href: ROUTES.pricing },
  { label: m.blog_link(), href: ROUTES.blog.index }
];

export const SITE_URL = "https://verseup.co";
