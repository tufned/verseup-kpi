import { createFileRoute, notFound } from "@tanstack/react-router";
import { getLocale } from "~/paraglide/runtime";
import { getArticleBySlug } from "~/entities/blog";
import blogCss from "~/widgets/blog/blog.css?url";
import { BlogArticlePage } from "~/widgets/blog";
import { buildBlogArticleHead, resolveLocale } from "~/widgets/blog/seo";

export const Route = createFileRoute("/{-$locale}/_marketing/blog/$slug")({
  loader: ({ params }) => {
    const article = getArticleBySlug(params.slug);
    if (!article) throw notFound();
    return { article };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData?.article) {
      return {
        meta: [{ title: "Article Not Found — VerseUp" }],
        links: [{ rel: "stylesheet", href: blogCss }]
      };
    }
    const locale = resolveLocale(params.locale);
    const head = buildBlogArticleHead(locale, loaderData.article);
    return {
      ...head,
      links: [...head.links, { rel: "stylesheet", href: blogCss }]
    };
  },
  component: BlogArticleRoute
});

function BlogArticleRoute() {
  const { article } = Route.useLoaderData();
  const locale = resolveLocale(getLocale());
  return <BlogArticlePage article={article} locale={locale} />;
}
