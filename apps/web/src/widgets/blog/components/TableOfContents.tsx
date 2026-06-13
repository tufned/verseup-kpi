import type { BlogBlock } from "~/entities/blog";
import { m } from "~/paraglide/messages";
import { collectHeadings } from "../utils";

interface TableOfContentsProps {
  blocks: BlogBlock[];
}

export function TableOfContents({ blocks }: TableOfContentsProps) {
  const headings = collectHeadings(blocks);
  if (headings.length === 0) return null;

  return (
    <aside className="hidden lg:block">
      <nav
        className="sticky top-28 flex flex-col gap-[0.6rem]"
        aria-label={m.blog_article_table_of_contents()}
      >
        <span className="blog-eyebrow">{m.blog_article_table_of_contents()}</span>
        <div className="flex flex-col gap-1">
          {headings.map((heading) => (
            <a
              key={heading.id}
              href={`#${heading.id}`}
              className="block border-l border-[color-mix(in_oklab,var(--primary)_10%,transparent)] py-1 pr-0 pl-[0.85rem] text-[0.8125rem] leading-[1.4] text-text-secondary transition-colors duration-200 hover:border-l-primary hover:text-primary"
            >
              {heading.text}
            </a>
          ))}
        </div>
      </nav>
    </aside>
  );
}
