import { cn } from "~/shared/lib/utils/cn";

interface ArticleMetaProps {
  items: (string | null | undefined)[];
  className?: string;
}

export function ArticleMeta({ items, className }: ArticleMetaProps) {
  const visible = items.filter((value): value is string => Boolean(value && value.trim().length));

  return (
    <div className={cn("blog-meta flex-wrap", className)}>
      {visible.map((item, index) => (
        <span key={`${index}-${item}`} className="inline-flex items-center gap-2">
          {index > 0 && <span className="blog-meta-dot" aria-hidden />}
          <span>{item}</span>
        </span>
      ))}
    </div>
  );
}
