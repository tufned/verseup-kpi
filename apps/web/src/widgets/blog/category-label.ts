import { m } from "~/paraglide/messages";
import type { BlogCategory } from "~/entities/blog";

export const getCategoryLabel = (category: BlogCategory): string => {
  switch (category) {
    case "business":
      return m.blog_category_business();
    case "craft":
      return m.blog_category_craft();
    case "growth":
      return m.blog_category_growth();
    case "product":
      return m.blog_category_product();
  }
};
