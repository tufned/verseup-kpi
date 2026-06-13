import type { PublicProfileResponse } from "~/entities/user/types/user.types";
import { SEO, SITE_URL } from "~/shared/config/constants/seo";
import { findCheckoutOffering } from "./checkout-profile";

interface CheckoutHeadParams {
  matches: Array<{
    loaderData?: unknown;
  }>;
  params: {
    publicSlug: string;
    offeringId: string;
  };
}

export function buildCheckoutHead({ matches, params }: CheckoutHeadParams) {
  const checkoutUrl = `${SITE_URL}/me/${encodeURIComponent(params.publicSlug)}/${encodeURIComponent(
    params.offeringId
  )}/checkout`;
  const profile = resolveCheckoutProfile(matches.at(-1)?.loaderData ?? matches.at(-2)?.loaderData);
  const offering = findCheckoutOffering(profile, params.offeringId);

  if (!profile || !offering) {
    return {
      meta: [
        { title: "Checkout" },
        { name: "description", content: SEO.description },
        { property: "og:title", content: "Checkout" },
        { property: "og:description", content: SEO.description },
        { property: "og:url", content: checkoutUrl }
      ],
      links: [{ rel: "canonical", href: checkoutUrl }]
    };
  }

  const title = `${offering.title} — ${profile.user.displayName}`;
  const description = offering.description || profile.user.bio || SEO.description;
  const image = profile.user.avatarUrl || `${SITE_URL}${SEO.ogImage}`;

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:image", content: image },
      { property: "og:url", content: checkoutUrl }
    ],
    links: [{ rel: "canonical", href: checkoutUrl }]
  };
}

function resolveCheckoutProfile(loaderData: unknown): PublicProfileResponse | null | undefined {
  if (loaderData && typeof loaderData === "object" && "profile" in loaderData) {
    return (loaderData as { profile?: PublicProfileResponse | null }).profile;
  }

  return loaderData as PublicProfileResponse | null | undefined;
}
