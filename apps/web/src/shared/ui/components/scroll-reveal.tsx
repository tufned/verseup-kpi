import { motion } from "motion/react";
import type { ReactNode } from "react";
import {
  fadeInUp,
  staggerContainer,
  staggerItem,
  viewportConfig
} from "~/shared/config/app/animations.config";

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  stagger?: boolean;
  delay?: number;
}

export function ScrollReveal({
  children,
  className = "",
  stagger = false,
  delay = 0
}: ScrollRevealProps) {
  if (stagger) {
    return (
      <motion.div
        initial="initial"
        whileInView="animate"
        viewport={viewportConfig}
        variants={staggerContainer}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial="initial"
      whileInView="animate"
      viewport={viewportConfig}
      variants={fadeInUp}
      className={className}
      style={{ transitionDelay: delay ? `${delay}ms` : undefined }}
    >
      {children}
    </motion.div>
  );
}

export function ScrollRevealItem({
  children,
  className = ""
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div variants={staggerItem} className={className}>
      {children}
    </motion.div>
  );
}
