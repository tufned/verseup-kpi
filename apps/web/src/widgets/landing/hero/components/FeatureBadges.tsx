import { Icon } from "~/shared/ui/components/icon";
import {
  BellDotIcon,
  Invoice03Icon,
  Calendar02Icon,
  MoneyExchange03Icon,
  BubbleChatCancelIcon,
  ComputerUserIcon
} from "@hugeicons/core-free-icons";
import { motion } from "motion/react";
import { m } from "~/paraglide/messages";
import type { HeroFeatureKey } from "../constants";

const getBadges = () =>
  [
    { key: "balanceTracking", label: m.hero_badge_payment_tracking(), icon: MoneyExchange03Icon },
    { key: "reminders", label: m.hero_badge_auto_reminders(), icon: BellDotIcon },
    {
      key: "cancellationRules",
      label: m.hero_badge_cancellation_rules(),
      icon: BubbleChatCancelIcon
    },
    { key: "studentPage", label: m.hero_badge_private_notes(), icon: ComputerUserIcon },
    { key: "scheduling", label: m.hero_badge_scheduling(), icon: Calendar02Icon }
  ] satisfies Array<{
    key: HeroFeatureKey;
    label: string;
    icon: typeof Invoice03Icon;
  }>;

interface FeatureBadgesProps {
  selectedFeatureKey: HeroFeatureKey;
  onSelectFeature: (featureKey: HeroFeatureKey) => void;
}

const activeClass = "bg-accent/9 text-text-accent";
const inactiveClass = "text-primary hover:bg-background-secondary cursor-pointer";

export function FeatureBadges({ selectedFeatureKey, onSelectFeature }: FeatureBadgesProps) {
  const badges = getBadges();
  return (
    <motion.div
      className="flex flex-wrap justify-center gap-2 sm:gap-2 md:max-w-3xl mx-auto"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-30px" }}
      transition={{ staggerChildren: 0.07, delayChildren: 0.15 }}
    >
      {badges.map((badge) => {
        const selected = selectedFeatureKey === badge.key;
        return (
          <motion.button
            key={badge.key}
            type="button"
            variants={badgeVariants}
            aria-pressed={selected}
            onClick={() => onSelectFeature(badge.key)}
            className={`flex min-w-20 flex-col items-center gap-2 corner-superellipse/1.125 rounded-2xl px-3 py-2 text-center transition-all duration-200 h-fit ${selected ? activeClass : inactiveClass}`}
          >
            <Icon icon={badge.icon} className="size-6 md:size-7" />
            <span className="text-xs sm:text-sm font-semibold leading-tight whitespace-pre-line">
              {badge.label}
            </span>
          </motion.button>
        );
      })}
    </motion.div>
  );
}

const badgeVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring" as const,
      visualDuration: 0.45,
      bounce: 0.25
    }
  }
};
