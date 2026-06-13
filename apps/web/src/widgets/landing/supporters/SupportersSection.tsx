import { m } from "~/paraglide/messages";
import { ScrollReveal } from "~/shared/ui/components/scroll-reveal";
import { Section } from "~/shared/ui/components/section";
import { getSupporters } from "./constants";

export function SupportersSection() {
  const supporters = getSupporters();

  return (
    <Section id="supported-by" padding="none" container={false}>
      <ScrollReveal className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-5 px-4 py-8 sm:px-12 md:flex-row md:gap-12 md:py-10 lg:px-16">
        <p className="text-sm font-medium text-text-tertiary">{m.supporters_label()}</p>

        <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
          {supporters.map((supporter) =>
            supporter.url ? (
              <a
                key={supporter.name}
                href={supporter.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  src={supporter.logoSrc}
                  alt={supporter.name}
                  className="h-10 w-auto max-w-[200px] object-contain transition-opacity duration-200 hover:opacity-80"
                />
              </a>
            ) : (
              <img
                key={supporter.name}
                src={supporter.logoSrc}
                alt={supporter.name}
                className="h-10 w-auto max-w-[200px] object-contain"
              />
            )
          )}
        </div>
      </ScrollReveal>
    </Section>
  );
}
