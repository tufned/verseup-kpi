import type { Transition, Variants } from "motion/react";

// ==========================================
// SPRING CONFIGURATIONS
// ==========================================

export const springConfig = {
  gentle: {
    type: "spring",
    stiffness: 100,
    damping: 15,
    mass: 1
  } as Transition,

  bouncy: {
    type: "spring",
    stiffness: 300,
    damping: 20,
    mass: 0.8
  } as Transition,

  stiff: {
    type: "spring",
    stiffness: 400,
    damping: 30,
    mass: 0.5
  } as Transition,

  smooth: {
    type: "spring",
    stiffness: 150,
    damping: 20,
    mass: 1
  } as Transition
};

// ==========================================
// BASE ANIMATION VARIANTS
// ==========================================

export const fadeInUp: Variants = {
  initial: { opacity: 0, y: 24 },
  animate: {
    opacity: 1,
    y: 0,
    transition: springConfig.gentle
  }
};

// ==========================================
// STAGGER ANIMATIONS
// ==========================================

export const staggerContainer: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1
    }
  }
};

export const staggerItem: Variants = {
  initial: { opacity: 0, y: 20 },
  animate: {
    opacity: 1,
    y: 0,
    transition: springConfig.gentle
  }
};

// ==========================================
// VIEWPORT CONFIG
// ==========================================

export const viewportConfig = {
  once: true,
  margin: "-100px 0px"
};

export const viewportConfigEager = {
  once: true,
  margin: "-50px 0px"
};
