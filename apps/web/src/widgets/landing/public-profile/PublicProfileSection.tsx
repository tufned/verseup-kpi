import { Link } from "@tanstack/react-router";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import { Icon } from "~/shared/ui/components/icon";
import { AccentHeadline } from "~/shared/ui/components/accent-headline";
import { Button } from "~/shared/ui/components/button";
import { ScrollReveal } from "~/shared/ui/components/scroll-reveal";
import { Section } from "~/shared/ui/components/section";
import { getPageIncludes, getPublicProfile } from "./constants";
import { StickyUrlChip } from "./components/StickyUrlChip";

export function PublicProfileSection() {
  const publicProfile = getPublicProfile();
  const pageIncludes = getPageIncludes();
  return (
    <>
      <Section id="get-clients-from-social">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(390px,0.92fr)_minmax(420px,1fr)] lg:gap-20">
          <ScrollReveal>
            <h2 className="section-headline mb-6">
              <AccentHeadline text={publicProfile.title} />
            </h2>

            <p className="mb-10 max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg">
              {publicProfile.description}
            </p>

            <div className="mb-10 flex flex-col gap-6">
              {pageIncludes.map((item) => (
                <div key={item.title} className="flex items-start gap-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/9">
                    <Icon icon={item.icon} className="size-5 text-text-accent" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-primary">{item.title}</h3>
                    <p className="mt-1 max-w-sm text-sm leading-relaxed text-text-secondary">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <Button asChild size="lg" className="rounded-full px-8">
              <Link to={localizeHref(ROUTES.signup)}>{m.public_profile_cta()}</Link>
            </Button>
          </ScrollReveal>

          <ScrollReveal>
            <div className="flex justify-center lg:justify-end">
              <div className="flex aspect-9/12 w-full max-w-[600px] items-end justify-center bg-[#EEF4FF] pt-8 corner-superellipse/1.5 rounded-[32px] md:rounded-[40px]">
                <img
                  src="/images/user-landing.webp"
                  alt="Public Profile"
                  className="w-auto max-w-[85%] sm:max-w-[76%] rounded-t-3xl object-contain object-bottom corner-superellipse/1.5"
                />
              </div>
            </div>
          </ScrollReveal>
        </div>
      </Section>

      <StickyUrlChip sectionId="get-clients-from-social" />
    </>
  );
}
