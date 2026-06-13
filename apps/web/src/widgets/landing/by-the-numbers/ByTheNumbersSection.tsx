import { motion } from "motion/react";
import { AccentHeadline } from "~/shared/ui/components/accent-headline";
import { ScrollReveal } from "~/shared/ui/components/scroll-reveal";
import { Section } from "~/shared/ui/components/section";
import { getByTheNumbersEyebrow, getByTheNumbersHeadline, getByTheNumbersStats } from "./constants";

export function ByTheNumbersSection() {
  const stats = getByTheNumbersStats();

  return (
    <Section id="by-the-numbers">
      <div className="mb-10 text-center md:mb-14">
        <ScrollReveal>
          <p className="mx-auto mb-5 w-fit rounded-full bg-accent/9 px-4 py-2 text-sm font-semibold text-text-accent">
            {getByTheNumbersEyebrow()}
          </p>
          <h2 className="section-headline">
            <AccentHeadline text={getByTheNumbersHeadline()} />
          </h2>
        </ScrollReveal>
      </div>

      <ScrollReveal>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 lg:gap-6">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.4, delay: index * 0.08, ease: "easeOut" }}
              whileHover={{ y: -4 }}
              className="group relative flex h-full flex-col gap-5 rounded-4xl bg-background-secondary p-7 corner-superellipse/1.5 transition-colors duration-300 hover:bg-accent/9 md:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="headline-font-accent text-4xl leading-none tracking-tight text-text-accent md:text-5xl">
                  {stat.value}
                </span>
              </div>

              <div className="mt-auto flex flex-col gap-2">
                <h3 className="text-xl font-semibold leading-snug text-primary">
                  {stat.emoji} {stat.label}
                </h3>
                <p className="text-sm leading-relaxed text-text-secondary">{stat.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </ScrollReveal>
    </Section>
  );
}
