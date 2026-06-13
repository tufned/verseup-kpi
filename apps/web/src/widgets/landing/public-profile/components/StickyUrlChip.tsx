import { ArrowUpRight01Icon, Link04Icon } from "@hugeicons/core-free-icons";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { m } from "~/paraglide/messages";
import { Icon } from "~/shared/ui/components/icon";
import { PUBLIC_PROFILE_EXAMPLE_LABEL, PUBLIC_PROFILE_EXAMPLE_URL } from "../constants";

export function StickyUrlChip({ sectionId }: { sectionId: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setShow(entry.isIntersecting), {
      rootMargin: "-80% 0px -10% 0px",
      threshold: 0
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [sectionId]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed bottom-10 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
          initial={{ y: 70, scale: 0.88 }}
          animate={{ y: 0, scale: 1 }}
          exit={{ y: 120, scale: 0.88 }}
          transition={{ duration: 0.9, ease: [0.05, 0.7, 0.1, 1] }}
        >
          <a
            href={PUBLIC_PROFILE_EXAMPLE_URL}
            aria-label={m.public_profile_example_link_aria()}
            className="pointer-events-auto inline-flex h-13 items-center rounded-full border border-input/50 bg-glass-background-secondary pl-4 pr-2 shadow-xs backdrop-blur-xl transition-all duration-200 hover:brightness-95 active:scale-[0.97]"
          >
            <Icon icon={Link04Icon} size={22} className="text-primary shrink-0" />
            <span className="whitespace-nowrap text-sm font-semibold text-primary ml-2 mr-3">
              {PUBLIC_PROFILE_EXAMPLE_LABEL}
            </span>
            <div className="flex items-center rounded-full bg-primary p-2">
              <Icon icon={ArrowUpRight01Icon} size={20} className="text-white shrink-0" />
            </div>
          </a>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
