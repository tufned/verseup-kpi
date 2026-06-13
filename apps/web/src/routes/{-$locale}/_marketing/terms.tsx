import { createFileRoute } from "@tanstack/react-router";
import { SUPPORT_EMAIL } from "@verseup/core";
import { m } from "~/paraglide/messages";
import { SITE_URL } from "~/shared/config/constants/seo";

type LegalLocale = "en" | "uk";

const resolveLocale = (locale?: string): LegalLocale => (locale === "uk" ? "uk" : "en");
const localePrefix = (locale: LegalLocale) => (locale === "uk" ? "/uk" : "");
const buildCanonicalUrl = (locale: LegalLocale) => `${SITE_URL}${localePrefix(locale)}/terms`;

const buildHead = (locale: LegalLocale) => {
  const canonical = buildCanonicalUrl(locale);
  const title = `${m.terms_title({}, { locale })} - VerseUp`;
  const description = m.terms_meta_description({}, { locale });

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

export const Route = createFileRoute("/{-$locale}/_marketing/terms")({
  head: ({ params }) => buildHead(resolveLocale(params.locale)),
  component: TermsPage
});

function TermsPage() {
  return (
    <div className="py-30 md:py-40">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <h1 className="mb-4 text-4xl font-bold text-slate-900">{m.terms_title()}</h1>
          <p className="text-slate-500">{m.terms_last_updated()}</p>
        </div>

        <div className="prose prose-slate max-w-none">
          <p className="mb-10 leading-relaxed text-slate-600">{m.terms_intro()}</p>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.terms_acceptance_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.terms_acceptance_agree()}</li>
              <li className="pl-2 leading-relaxed">{m.terms_acceptance_disagree()}</li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.terms_registration_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.terms_registration_google()}</li>
              <li className="pl-2 leading-relaxed">{m.terms_registration_accurate()}</li>
              <li className="pl-2 leading-relaxed">{m.terms_registration_responsibility()}</li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.terms_service_use_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.terms_service_use_scope()}</li>
              <li className="pl-2 leading-relaxed">{m.terms_service_use_lawful()}</li>
              <li className="pl-2 leading-relaxed">{m.terms_service_use_restrictions()}</li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.terms_tutor_responsibilities_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.terms_tutor_responsibilities_accuracy()}</li>
              <li className="pl-2 leading-relaxed">{m.terms_tutor_responsibilities_consents()}</li>
              <li className="pl-2 leading-relaxed">
                {m.terms_tutor_responsibilities_relationships()}
              </li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.terms_payments_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.terms_payments_display()}</li>
              <li className="pl-2 leading-relaxed">{m.terms_payments_verseup_not_party()}</li>
              <li className="pl-2 leading-relaxed">{m.terms_payments_details()}</li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.terms_intellectual_property_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.terms_intellectual_property_verseup()}</li>
              <li className="pl-2 leading-relaxed">{m.terms_intellectual_property_user()}</li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.terms_availability_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.terms_availability_reliable()}</li>
              <li className="pl-2 leading-relaxed">{m.terms_availability_changes()}</li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.terms_termination_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.terms_termination_user()}</li>
              <li className="pl-2 leading-relaxed">{m.terms_termination_service()}</li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.terms_liability_title()}
            </h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.terms_liability_as_is()}</li>
              <li className="pl-2 leading-relaxed">{m.terms_liability_damages()}</li>
            </ol>
          </section>

          <section className="mb-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">{m.terms_law_title()}</h2>
            <ol className="ml-4 list-decimal space-y-3 text-slate-600">
              <li className="pl-2 leading-relaxed">{m.terms_law_ukraine()}</li>
            </ol>
          </section>

          <section className="mb-10 last:mb-0">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900">
              {m.terms_contact_title()}
            </h2>
            <p className="mb-4 leading-relaxed text-slate-600">{m.terms_contact_intro()}</p>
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
