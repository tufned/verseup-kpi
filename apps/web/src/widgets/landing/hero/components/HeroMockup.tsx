import { AnimatePresence, motion } from "motion/react";
import { cn } from "~/shared/lib/utils/cn";
import type { HeroFeatureKey } from "../constants";

interface HeroMockupProps {
  featureKey: HeroFeatureKey;
  imageSrc: string;
  imageClassName?: string;
}

export function HeroMockup({ featureKey, imageSrc, imageClassName }: HeroMockupProps) {
  return (
    <div className="relative mx-auto w-[90%] max-w-5xl lg:w-[85%]">
      <div className="relative flex h-[320px] items-center justify-center sm:h-[420px] lg:h-[520px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.img
            key={featureKey}
            src={imageSrc}
            alt="Hero mockup"
            className={cn(
              "absolute inset-0 m-auto h-auto max-h-full w-auto max-w-full object-contain",
              imageClassName
            )}
            initial={{ opacity: 0, y: 18, scale: 0.985, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -10, scale: 0.99, filter: "blur(2px)" }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          />
        </AnimatePresence>
      </div>
    </div>
  );
}
