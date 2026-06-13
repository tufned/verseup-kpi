import { useMemo, useState } from "react";
import { BLOG_CATEGORIES, type BlogCategory } from "~/entities/blog";
import { m } from "~/paraglide/messages";
import { getCategoryLabel } from "../category-label";

type FilterValue = BlogCategory | "all";

interface CategoryPillsProps {
  available: BlogCategory[];
  onChange?: (value: FilterValue) => void;
  active?: FilterValue;
  defaultValue?: FilterValue;
}

export function CategoryPills({
  available,
  onChange,
  active,
  defaultValue = "all"
}: CategoryPillsProps) {
  const [internal, setInternal] = useState<FilterValue>(defaultValue);
  const value = active ?? internal;

  const visible = useMemo<FilterValue[]>(
    () => ["all", ...BLOG_CATEGORIES.filter((category) => available.includes(category))],
    [available]
  );

  const handleClick = (next: FilterValue) => {
    if (active === undefined) setInternal(next);
    onChange?.(next);
  };

  return (
    <div className="flex flex-wrap items-center gap-2" role="tablist">
      {visible.map((entry) => {
        const label = entry === "all" ? m.blog_index_all_categories() : getCategoryLabel(entry);
        const isActive = value === entry;
        return (
          <button
            key={entry}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => handleClick(entry)}
            className="blog-pill"
            data-active={isActive}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
