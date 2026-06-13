import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

export function FinalCTAAnimated({ children }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end end"]
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 30,
    damping: 10,
    mass: 0.2
  });

  const scale = useTransform(smoothProgress, [0, 0.8], [0.92, 1]);
  const y = useTransform(scrollYProgress, [0, 0.8], [60, 0]);

  return (
    <div ref={containerRef} className="relative px-4 sm:px-6 md:px-12">
      <motion.div
        className="rounded-[36px] md:rounded-[44px] corner-superellipse/1.5 bg-primary"
        style={{ scale, y }}
      >
        {children}
      </motion.div>
    </div>
  );
}
