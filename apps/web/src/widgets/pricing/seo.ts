import { SEO, SITE_URL } from "~/shared/config/constants/seo";
import { baseLocale } from "~/paraglide/runtime";
import { m } from "~/paraglide/messages";
import { Locale, LOCALES } from "~/shared/config/constants/locales";
import {
  ANNUAL_PRICE_USD,
  PRICING_MESSAGE_VALUES,
  PRICING_PLANS,
  formatUsdPrice
} from "./constants";

export type PricingLocale = Locale;

export const resolvePricingLocale = (raw: string | undefined): PricingLocale => {
  if (raw && (LOCALES as readonly string[]).includes(raw)) return raw as PricingLocale;
  return baseLocale as PricingLocale;
};

const pricingLocalePrefix = (locale: PricingLocale) =>
  locale === (baseLocale as PricingLocale) ? "" : `/${locale}`;

const buildPricingCanonicalUrl = (locale: PricingLocale) =>
  `${SITE_URL}${pricingLocalePrefix(locale)}/pricing`;

const buildPricingFaqItems = (locale: PricingLocale) => [
  {
    question: m.pricing_faq_1_question({}, { locale }),
    answer: m.pricing_faq_1_answer(PRICING_MESSAGE_VALUES, { locale })
  },
  {
    question: m.pricing_faq_2_question({}, { locale }),
    answer: m.pricing_faq_2_answer({}, { locale })
  },
  {
    question: m.pricing_faq_3_question({}, { locale }),
    answer: m.pricing_faq_3_answer({}, { locale })
  },
  {
    question: m.pricing_faq_4_question({}, { locale }),
    answer: m.pricing_faq_4_answer({}, { locale })
  },
  {
    question: m.pricing_faq_5_question({}, { locale }),
    answer: m.pricing_faq_5_answer({}, { locale })
  }
];

const buildPricingJsonLd = (locale: PricingLocale) => {
  const canonical = buildPricingCanonicalUrl(locale);
  const description = m.pricing_meta_description(PRICING_MESSAGE_VALUES, { locale });

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/#software`,
        name: "VerseUp",
        url: canonical,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        description,
        offers: [
          {
            "@type": "Offer",
            name: "Pro Monthly",
            price: PRICING_PLANS.monthly.priceUsd,
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            url: canonical,
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: PRICING_PLANS.monthly.priceUsd,
              priceCurrency: "USD",
              unitText: "MONTH"
            }
          },
          {
            "@type": "Offer",
            name: "Pro Yearly",
            price: ANNUAL_PRICE_USD,
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            url: canonical,
            description: `${formatUsdPrice(PRICING_PLANS.yearly.priceUsd)} per month, billed yearly.`,
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: PRICING_PLANS.yearly.priceUsd,
              priceCurrency: "USD",
              unitText: "MONTH"
            }
          }
        ]
      },
      {
        "@type": "FAQPage",
        "@id": `${canonical}#faq`,
        mainEntity: buildPricingFaqItems(locale).map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer
          }
        }))
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item:
              locale === (baseLocale as PricingLocale) ? `${SITE_URL}/` : `${SITE_URL}/${locale}`
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Pricing",
            item: canonical
          }
        ]
      }
    ]
  };
};

export const buildPricingHead = (locale: PricingLocale) => {
  const canonical = buildPricingCanonicalUrl(locale);
  const ogImage = `${SITE_URL}${SEO.ogImage}`;
  const title = m.pricing_meta_title({}, { locale });
  const description = m.pricing_meta_description(PRICING_MESSAGE_VALUES, { locale });

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:image", content: ogImage },
      { property: "og:url", content: canonical },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: ogImage }
    ],
    links: [
      { rel: "canonical", href: canonical },
      { rel: "alternate", hrefLang: "en", href: `${SITE_URL}/pricing` },
      { rel: "alternate", hrefLang: "uk", href: `${SITE_URL}/uk/pricing` },
      { rel: "alternate", hrefLang: "x-default", href: `${SITE_URL}/pricing` }
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(buildPricingJsonLd(locale))
      }
    ]
  };
};
