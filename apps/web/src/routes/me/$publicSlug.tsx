import { Outlet, createFileRoute, useLocation } from "@tanstack/react-router";
import { useEffect } from "react";
import { fetchPublicProfile } from "~/entities/user";
import { getOptionalServerAuthMe } from "~/features/session";
import { useSessionStore } from "~/features/session/model";
import { SEO, SITE_URL } from "~/shared/config/constants/seo";
import {
  setServerLocaleFromLanguage,
  useSyncedEntityLocale
} from "~/shared/lib/i18n/entity-locale";
import { getResponseStatus } from "~/shared/lib/http-errors";
import { validateClientTokenSearch } from "~/shared/lib/router/client-token-search";
import { PublicFooter } from "~/widgets/public-footer";

export const Route = createFileRoute("/me/$publicSlug")({
  validateSearch: validateClientTokenSearch,
  beforeLoad: async () => {
    const authMe = await getOptionalServerAuthMe();

    return { authMe };
  },
  loaderDeps: ({ search }) => ({
    clientToken: search?.clientToken
  }),
  loader: async ({ params, deps }) => {
    try {
      const profile = await fetchPublicProfile(params.publicSlug);

      if (!deps.clientToken) {
        setServerLocaleFromLanguage(profile.user.language);
      }

      return profile;
    } catch (error) {
      if (getResponseStatus(error) === 404) {
        return null;
      }

      throw error;
    }
  },
  head: ({ loaderData, params }) => {
    const profileUrl = `${SITE_URL}/me/${encodeURIComponent(params.publicSlug)}`;

    if (!loaderData) {
      return {
        meta: [
          { title: "Profile Not Found | VerseUp" },
          { name: "description", content: SEO.description },
          { property: "og:title", content: "Profile Not Found | VerseUp" },
          { property: "og:description", content: SEO.description },
          { property: "og:url", content: profileUrl }
        ],
        links: [{ rel: "canonical", href: profileUrl }]
      };
    }

    const title = loaderData.user.displayName;
    const description =
      loaderData.user.bio || loaderData.offerings[0]?.description || SEO.description;
    const image = loaderData.user.avatarUrl || `${SITE_URL}${SEO.ogImage}`;

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { property: "og:image", content: image },
        { property: "og:url", content: profileUrl }
      ],
      links: [{ rel: "canonical", href: profileUrl }]
    };
  },
  component: PublicProfileLayout
});

function PublicProfileLayout() {
  const profile = Route.useLoaderData();
  const { authMe } = Route.useRouteContext();
  const search = Route.useSearch() ?? {};
  const location = useLocation();
  const hydrateFromSsr = useSessionStore((state) => state.hydrateFromSsr);
  const isClientCheckout = Boolean(search.clientToken && location.pathname.includes("/checkout"));

  useEffect(() => {
    if (authMe) {
      hydrateFromSsr(authMe);
    }
  }, [authMe, hydrateFromSsr]);

  useSyncedEntityLocale(isClientCheckout ? undefined : profile?.user.language);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="flex-1">
        <Outlet />
      </main>

      <PublicFooter />
    </div>
  );
}
