import { SOCIALS, SUPPORT_EMAIL } from "@verseup/core";
import { m } from "~/paraglide/messages";
import { baseLocale } from "~/paraglide/runtime";
import { Locale, LOCALES } from "~/shared/config/constants/locales";
import { SEO, SITE_URL } from "~/shared/config/constants/seo";
import { ANNUAL_PRICE_USD, PRICING_PLANS } from "~/widgets/pricing/constants";

export type LandingLocale = Locale;

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const APP_ID = `${SITE_URL}/#webapp`;
const OG_IMAGE_URL = `${SITE_URL}${SEO.ogImage}`;

export const resolveLandingLocale = (raw: string | undefined): LandingLocale => {
  if (raw && (LOCALES as readonly string[]).includes(raw)) return raw as LandingLocale;
  return baseLocale as LandingLocale;
};

const localePrefix = (locale: LandingLocale) =>
  locale === (baseLocale as LandingLocale) ? "" : `/${locale}`;

const languageTag = (locale: LandingLocale) => (locale === Locale.UK ? "uk-UA" : "en-US");

const ogLocale = (locale: LandingLocale) => (locale === Locale.UK ? "uk_UA" : "en_US");

export const buildLandingCanonicalUrl = (locale: LandingLocale) =>
  `${SITE_URL}${localePrefix(locale) || "/"}`;

const buildLandingAlternates = () => [
  { rel: "alternate" as const, hrefLang: "en", href: `${SITE_URL}/` },
  { rel: "alternate" as const, hrefLang: "uk", href: `${SITE_URL}/uk` },
  { rel: "alternate" as const, hrefLang: "x-default", href: `${SITE_URL}/` }
];

const buildLandingJsonLd = (locale: LandingLocale) => {
  const canonical = buildLandingCanonicalUrl(locale);
  const pricingUrl = `${SITE_URL}${localePrefix(locale)}/pricing`;
  const title = m.landing_meta_title({}, { locale });
  const description = m.landing_meta_description({}, { locale });

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: "VerseUp",
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/icons/favicon.svg`,
          contentUrl: `${SITE_URL}/icons/favicon.svg`,
          caption: "VerseUp"
        },
        sameAs: SOCIALS.map((social) => social.href),
        email: SUPPORT_EMAIL
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: "VerseUp",
        url: SITE_URL,
        publisher: { "@id": ORGANIZATION_ID },
        inLanguage: ["en-US", "uk-UA"]
      },
      {
        "@type": "WebApplication",
        "@id": APP_ID,
        name: "VerseUp",
        url: SITE_URL,
        description,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        browserRequirements: "Requires a modern web browser",
        provider: { "@id": ORGANIZATION_ID },
        audience: {
          "@type": "Audience",
          audienceType:
            locale === Locale.UK
              ? "Незалежні фахівці онлайн-послуг"
              : "Independent online service providers"
        },
        offers: [
          {
            "@type": "Offer",
            name: locale === Locale.UK ? "Щомісячний тариф VerseUp Pro" : "VerseUp Pro Monthly",
            price: PRICING_PLANS.monthly.priceUsd,
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            url: pricingUrl
          },
          {
            "@type": "Offer",
            name: locale === Locale.UK ? "Річний тариф VerseUp Pro" : "VerseUp Pro Annual",
            price: ANNUAL_PRICE_USD,
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            url: pricingUrl
          }
        ]
      },
      {
        "@type": "WebPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: title,
        description,
        inLanguage: languageTag(locale),
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": APP_ID },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: OG_IMAGE_URL,
          width: 2400,
          height: 1260
        }
      }
    ]
  };
};

export const buildLandingHead = (locale: LandingLocale) => {
  const canonical = buildLandingCanonicalUrl(locale);
  const title = m.landing_meta_title({}, { locale });
  const description = m.landing_meta_description({}, { locale });
  const imageAlt = m.landing_meta_image_alt({}, { locale });
  const localeTag = ogLocale(locale);
  const alternateLocale = ogLocale(locale === Locale.UK ? Locale.EN : Locale.UK);

  return {
    meta: [
      { title },
      { name: "description", content: description },
      {
        name: "robots",
        content: "index,follow,max-snippet:-1,max-image-preview:large,max-video-preview:-1"
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "VerseUp" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { property: "og:image", content: OG_IMAGE_URL },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "2400" },
      { property: "og:image:height", content: "1260" },
      { property: "og:image:alt", content: imageAlt },
      { property: "og:locale", content: localeTag },
      { property: "og:locale:alternate", content: alternateLocale },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: OG_IMAGE_URL },
      { name: "twitter:image:alt", content: imageAlt }
    ],
    links: [{ rel: "canonical", href: canonical }, ...buildLandingAlternates()],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(buildLandingJsonLd(locale))
      }
    ]
  };
};
