import { Link } from "@tanstack/react-router";
import { AccentHeadline } from "~/shared/ui/components/accent-headline";
import { Button } from "~/shared/ui/components/button";
import ROUTES from "~/shared/config/app/routes.config";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import { FinalCTAAnimated } from "./components/FinalCTAAnimated";
import { BOOK_A_DEMO_URL } from "../hero/constants";
import { getFinalCta } from "./constants";

export function FinalCTASection() {
  const finalCta = getFinalCta();
  return (
    <section
      id="final-cta"
      className="mx-auto max-w-7xl overflow-hidden pt-16 pb-8 sm:pt-20 sm:pb-10"
    >
      <FinalCTAAnimated>
        <div className="px-8 sm:px-14 lg:px-20 pb-10 pt-6 sm:pb-16 sm:pt-10 flex flex-col items-center text-center">
          <img src="/images/Chill-Time.svg" alt="Chill Time" className="w-full max-w-[250px]" />

          <h2 className="section-headline text-white! [&_span]:text-white!">
            <AccentHeadline text={finalCta.headline} />
          </h2>

          <div className="mt-10 flex w-full flex-col items-center gap-5">
            <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
              <Button
                asChild
                size="lg"
                variant="light"
                className="w-full rounded-full px-8 sm:w-auto"
              >
                <Link to={localizeHref(ROUTES.signup)}>{finalCta.cta}</Link>
              </Button>

              <Button
                asChild
                size="lg"
                variant="outline-dark"
                className="w-full rounded-full px-8 text-white sm:w-auto"
              >
                <a href={BOOK_A_DEMO_URL}>{finalCta.bookDemoCta}</a>
              </Button>
            </div>

            <p className="text-sm font-medium text-text-tertiary">{finalCta.socialProof}</p>
          </div>

          <p className="mt-2 text-sm text-text-tertiary font-medium">{finalCta.trustLine}</p>
        </div>
      </FinalCTAAnimated>
    </section>
  );
}
