import { Locale } from "~/shared/config/constants/locales";

const LOCALE_BCP47: Record<Locale, string> = {
  [Locale.EN]: "en-US",
  [Locale.UK]: "uk-UA"
};

export const formatBlogDate = (iso: string, locale: Locale): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(LOCALE_BCP47[locale] ?? "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  }).format(date);
};

import type { BlogBlock } from "~/entities/blog";

export const collectHeadings = (blocks: BlogBlock[]) => {
  let index = 0;
  return blocks
    .filter((block): block is Extract<BlogBlock, { type: "h2" }> => block.type === "h2")
    .map((block) => {
      index += 1;
      const cleanText = block.text.replace(/\[\[|\]\]/g, "");
      return {
        id: headingId(block.text, index),
        text: cleanText
      };
    });
};

export const headingId = (text: string, index: number): string => {
  const base = text
    .toLowerCase()
    .replace(/\[\[|\]\]/g, "")
    .replace(/[^a-z0-9À-ɏЀ-ӿ\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return base ? `${base}-${index}` : `section-${index}`;
};
