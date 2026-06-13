import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";
export { BOOK_A_DEMO_URL } from "~/shared/config/app/external-links.config";

export const HERO_PROBLEM_ILLUSTRATIONS = {
  en: "/images/hero-sketch.svg",
  uk: "/images/hero-sketch-uk.svg"
} as const;
export const VIDEO_EMBED_URL =
  "https://www.youtube.com/embed/2r0dzMLcydo?autoplay=1&rel=0&playsinline=1&enablejsapi=1";
export const VIDEO_DEFAULT_PLAYBACK_RATE = 1.5;

export const HERO_FEATURE_KEYS = [
  "balanceTracking",
  "reminders",
  "cancellationRules",
  "studentPage",
  "scheduling"
] as const;

export type HeroFeatureKey = (typeof HERO_FEATURE_KEYS)[number];

export const DEFAULT_HERO_FEATURE_KEY: HeroFeatureKey = "balanceTracking";

export const HERO_MOCKUP_IMAGES = {
  balanceTracking: "/images/features/payments-tracking.webp",
  reminders: "/images/features/reminders.webp",
  cancellationRules: "/images/features/cancellation-policy.webp",
  studentPage: "/images/features/client-space.webp",
  scheduling: "/images/features/rescheduling.webp"
} satisfies Record<HeroFeatureKey, string>;

export const HERO_MOCKUP_IMAGE_CLASSES = {
  balanceTracking: "rounded-xl md:rounded-3xl",
  reminders: "rounded-xl md:rounded-2xl",
  cancellationRules: "rounded-3xl sm:rounded-4xl",
  studentPage: "rounded-xl sm:rounded-2xl",
  scheduling: "rounded-xl sm:rounded-3xl"
} satisfies Record<HeroFeatureKey, string>;

export const HERO_MOCKUP_BACKGROUNDS = {
  balanceTracking: "#EEE3FF",
  reminders: "#DDF4EA",
  cancellationRules: "#FFE4DF",
  studentPage: "#E1ECFF",
  scheduling: "#E9F6D8"
} satisfies Record<HeroFeatureKey, string>;

export const getHeroProblemHeadline = () => m.hero_problem_headline();
export const getHeroProblemIllustration = () =>
  HERO_PROBLEM_ILLUSTRATIONS[getLocale() === "uk" ? "uk" : "en"];

export const getHeroMockupImage = (featureKey: HeroFeatureKey) =>
  HERO_MOCKUP_IMAGES[featureKey] ?? HERO_MOCKUP_IMAGES[DEFAULT_HERO_FEATURE_KEY];

export const getHeroMockupImageClass = (featureKey: HeroFeatureKey) =>
  HERO_MOCKUP_IMAGE_CLASSES[featureKey] ?? "";

export const getHeroMockupBackground = (featureKey: HeroFeatureKey) =>
  HERO_MOCKUP_BACKGROUNDS[featureKey] ?? HERO_MOCKUP_BACKGROUNDS[DEFAULT_HERO_FEATURE_KEY];

export const getHeroMockupCopy = (featureKey: HeroFeatureKey) => {
  const copy = {
    balanceTracking: {
      title: m.hero_mockup_balance_title()
    },
    reminders: {
      title: m.hero_mockup_reminders_title()
    },
    cancellationRules: {
      title: m.hero_mockup_cancellation_title()
    },
    studentPage: {
      title: m.hero_mockup_client_space_title()
    },
    scheduling: {
      title: m.hero_mockup_scheduling_title()
    }
  } satisfies Record<HeroFeatureKey, { title: string }>;

  return copy[featureKey] ?? copy[DEFAULT_HERO_FEATURE_KEY];
};

export const heroContainerVariants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.1
    }
  }
};

export const heroItemVariants = {
  hidden: {
    opacity: 0,
    y: 20,
    filter: "blur(4px)"
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      type: "spring" as const,
      visualDuration: 0.4,
      bounce: 0.25
    }
  }
};
