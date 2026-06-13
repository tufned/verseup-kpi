import { createFileRoute } from "@tanstack/react-router";
import { getLocale } from "~/paraglide/runtime";
import blogCss from "~/widgets/blog/blog.css?url";
import { BlogIndexPage } from "~/widgets/blog";
import { buildBlogIndexHead, resolveLocale } from "~/widgets/blog/seo";

export const Route = createFileRoute("/{-$locale}/_marketing/blog/")({
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const head = buildBlogIndexHead(locale);
    return {
      ...head,
      links: [...head.links, { rel: "stylesheet", href: blogCss }]
    };
  },
  component: BlogIndexRoute
});

function BlogIndexRoute() {
  const locale = resolveLocale(getLocale());
  return <BlogIndexPage locale={locale} />;
}
