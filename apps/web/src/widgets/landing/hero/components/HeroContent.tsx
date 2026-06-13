import { Icon } from "~/shared/ui/components/icon";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import {
  BOOK_A_DEMO_URL,
  DEFAULT_HERO_FEATURE_KEY,
  HERO_FEATURE_KEYS,
  getHeroMockupBackground,
  getHeroMockupImage,
  getHeroMockupImageClass,
  getHeroMockupCopy,
  getHeroProblemHeadline,
  getHeroProblemIllustration,
  heroContainerVariants,
  heroItemVariants
} from "../constants";
import type { HeroFeatureKey } from "../constants";
import { FeatureBadges } from "./FeatureBadges";
import { HeroMockup } from "./HeroMockup";
import { AccentHeadline } from "~/shared/ui/components/accent-headline";
import { Button } from "~/shared/ui/components/button";
import { Link } from "@tanstack/react-router";
import ROUTES from "~/shared/config/app/routes.config";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import { m } from "~/paraglide/messages";

export function HeroContent() {
  const mockupSectionRef = useRef<HTMLDivElement>(null);
  const [selectedFeatureKey, setSelectedFeatureKey] =
    useState<HeroFeatureKey>(DEFAULT_HERO_FEATURE_KEY);
  const selectedFeatureTitle = getHeroMockupCopy(selectedFeatureKey);
  const heroProblemIllustration = getHeroProblemIllustration();

  const handlePreviousFeature = () => {
    setSelectedFeatureKey((currentFeatureKey) => {
      const currentIndex = HERO_FEATURE_KEYS.indexOf(currentFeatureKey);
      const previousIndex = currentIndex <= 0 ? HERO_FEATURE_KEYS.length - 1 : currentIndex - 1;

      return HERO_FEATURE_KEYS[previousIndex] ?? DEFAULT_HERO_FEATURE_KEY;
    });
  };

  const handleNextFeature = () => {
    setSelectedFeatureKey((currentFeatureKey) => {
      const currentIndex = HERO_FEATURE_KEYS.indexOf(currentFeatureKey);
      const nextIndex = currentIndex >= HERO_FEATURE_KEYS.length - 1 ? 0 : currentIndex + 1;

      return HERO_FEATURE_KEYS[nextIndex] ?? DEFAULT_HERO_FEATURE_KEY;
    });
  };

  return (
    <motion.div
      className="flex flex-1 flex-col items-center justify-center"
      variants={heroContainerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="mx-auto mb-16 grid w-full max-w-7xl flex-1 items-center gap-10 px-4 sm:px-6 md:mb-20 lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.92fr)] lg:gap-14 lg:px-12">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <motion.h1
            className="mb-4 w-full max-w-4xl text-4xl font-bold md:mb-5 md:text-5xl lg:text-6xl"
            variants={heroItemVariants}
          >
            <AccentHeadline text={getHeroProblemHeadline()} className="font-semibold!" />
          </motion.h1>

          <motion.p
            className="mb-9 max-w-[620px] text-lg leading-[1.3] text-text-secondary sm:text-xl"
            variants={heroItemVariants}
          >
            {m.hero_subheadline()}
          </motion.p>

          <motion.div id="hero-cta" className="w-full max-w-xl" variants={heroItemVariants}>
            <div className="flex flex-col items-center gap-4 lg:items-start">
              <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
                <Button asChild size="lg" className="w-full rounded-full px-8 sm:w-auto">
                  <Link to={localizeHref(ROUTES.signup)}>{m.hero_cta()}</Link>
                </Button>

                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="w-full rounded-full px-8 sm:w-auto"
                >
                  <a href={BOOK_A_DEMO_URL}>{m.hero_book_demo_cta()}</a>
                </Button>
              </div>

              <p className="ml-1 text-sm font-medium text-text-tertiary">{m.hero_social_proof()}</p>
            </div>
          </motion.div>
        </div>

        <motion.div
          variants={heroItemVariants}
          className="relative order-first mx-auto flex w-full max-w-[560px] flex-col items-center justify-center lg:order-0 lg:ml-auto"
        >
          <div className="relative h-[280px] w-full sm:h-[360px] lg:h-[420px]" aria-hidden="true">
            <motion.img
              src={heroProblemIllustration}
              alt=""
              className="absolute inset-0 h-full w-full object-contain"
              initial={{ opacity: 0, scale: 0.985, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </motion.div>
      </div>

      <div ref={mockupSectionRef} className="w-full xl:px-12">
        <div className="mb-8 flex justify-center px-4">
          <FeatureBadges
            selectedFeatureKey={selectedFeatureKey}
            onSelectFeature={setSelectedFeatureKey}
          />
        </div>

        <motion.div
          className="relative mx-auto flex w-full max-w-8xl flex-col justify-center rounded-0 pt-10 pb-16 sm:py-14 transition-colors duration-500 corner-superellipse/1.5 lg:py-16 xl:rounded-[40px]"
          style={{ backgroundColor: getHeroMockupBackground(selectedFeatureKey) }}
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{
            type: "spring",
            visualDuration: 0.5,
            bounce: 0.2
          }}
        >
          <div className="relative mx-auto mb-14 w-full sm:max-w-4xl px-3 text-center min-h-12 sm:min-h-16 sm:px-24 lg:mb-10">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={selectedFeatureKey}
                initial={{ opacity: 0, y: 10, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -8, filter: "blur(2px)" }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <h2 className="text-2xl font-semibold text-primary sm:text-3xl lg:text-[34px]">
                  {selectedFeatureTitle.title}
                </h2>
              </motion.div>
            </AnimatePresence>
          </div>

          <HeroMockup
            featureKey={selectedFeatureKey}
            imageSrc={getHeroMockupImage(selectedFeatureKey)}
            imageClassName={getHeroMockupImageClass(selectedFeatureKey)}
          />

          <HeroMockupNavButton direction="previous" onClick={handlePreviousFeature} />
          <HeroMockupNavButton direction="next" onClick={handleNextFeature} />
        </motion.div>
      </div>
    </motion.div>
  );
}

interface HeroMockupNavButtonProps {
  direction: "previous" | "next";
  onClick: () => void;
}

function HeroMockupNavButton({ direction, onClick }: HeroMockupNavButtonProps) {
  const isPrevious = direction === "previous";

  return (
    <button
      type="button"
      aria-label={isPrevious ? "Previous hero mockup" : "Next hero mockup"}
      onClick={onClick}
      className={`group absolute inset-y-0 z-10 flex w-14 cursor-pointer items-center justify-center focus-visible:outline-none sm:w-[88px] lg:w-[104px] ${
        isPrevious ? "left-0" : "right-0"
      }`}
    >
      <span className="hidden sm:flex size-8 items-center justify-center rounded-full border border-input bg-glass-background-secondary text-text-secondary shadow-xs backdrop-blur-md transition-colors duration-150 group-hover:bg-glass-background-secondary/90 group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 sm:size-10">
        <Icon
          icon={isPrevious ? ArrowLeft01Icon : ArrowRight01Icon}
          strokeWidth={2.4}
          className="size-5 md:size-7"
        />
      </span>
    </button>
  );
}
