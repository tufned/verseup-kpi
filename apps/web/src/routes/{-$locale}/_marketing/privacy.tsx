import { createFileRoute } from "@tanstack/react-router";
import { SUPPORT_EMAIL } from "@verseup/core";
import { m } from "~/paraglide/messages";
import { SITE_URL } from "~/shared/config/constants/seo";

type LegalLocale = "en" | "uk";

const resolveLocale = (locale?: string): LegalLocale => (locale === "uk" ? "uk" : "en");
const localePrefix = (locale: LegalLocale) => (locale === "uk" ? "/uk" : "");
const buildCanonicalUrl = (locale: LegalLocale) => `${SITE_URL}${localePrefix(locale)}/privacy`;

const buildHead = (locale: LegalLocale) => {
  const canonical = buildCanonicalUrl(locale);
  const title = `${m.privacy_title({}, { locale })} - VerseUp`;
  const description = m.privacy_meta_description({}, { locale });

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description }
    ],
    links: [{ rel: "canonical", href: canonical }]
  };
};

export const Route = createFileRoute("/{-$locale}/_marketing/privacy")({
  head: ({ params }) => buildHead(resolveLocale(params.locale)),
  component: PrivacyPage
});

function PrivacyPage() {
  return (
    <div className="py-30 md:py-40">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <h1 className="mb-4 text-4xl font-bold text-slate-900">{m.privacy_title()}</h1>
          <p className="text-slate-500">{m.privacy_last_updated()}</p>
        </div>

        <div className="prose prose-slate max-w-none">
          <p className="mb-10 leading-relaxed text-slate-600">{m.privacy_intro()}</p>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.privacy_general_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.privacy_general_registration()}</li>
              <li className="pl-2 leading-relaxed">{m.privacy_general_disagreement()}</li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">{m.privacy_data_title()}</h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">
                <strong>{m.privacy_data_google_label()} </strong>
                {m.privacy_data_google_text()}
              </li>
              <li className="pl-2 leading-relaxed">
                <strong>{m.privacy_data_manual_label()} </strong>
                {m.privacy_data_manual_text()}
              </li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.privacy_processing_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.privacy_processing_identification()}</li>
              <li className="pl-2 leading-relaxed">{m.privacy_processing_notifications()}</li>
              <li className="pl-2 leading-relaxed">{m.privacy_processing_support()}</li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.privacy_roles_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">
                <strong>{m.privacy_roles_controller_label()} </strong>
                {m.privacy_roles_controller_text()}
              </li>
              <li className="pl-2 leading-relaxed">
                <strong>{m.privacy_roles_processor_label()} </strong>
                {m.privacy_roles_processor_text()}
              </li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.privacy_third_parties_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.privacy_third_parties_text()}</li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.privacy_erasure_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.privacy_erasure_request()}</li>
              <li className="pl-2 leading-relaxed">{m.privacy_erasure_processing()}</li>
            </ol>
          </section>

          <section className="mb-10 last:mb-0">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.privacy_contact_title()}
            </h2>
            <p className="mb-4 leading-relaxed text-slate-600">{m.privacy_contact_intro()}</p>
            <p className="mt-4 text-slate-600">
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-blue-600 hover:underline">
                {SUPPORT_EMAIL}
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
