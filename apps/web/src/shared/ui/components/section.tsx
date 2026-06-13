import type { ReactNode } from "react";

type SectionBackground = "white" | "muted" | "dark" | "light-gradient";
type SectionPadding = "none" | "sm" | "md" | "lg" | "xl";

interface SectionProps {
  id?: string;
  className?: string;
  background?: SectionBackground;
  padding?: SectionPadding;
  container?: boolean;
  children: ReactNode;
}

const bgClasses: Record<SectionBackground, string> = {
  white: "bg-background",
  muted: "bg-background-secondary",
  dark: "bg-zinc-900 text-white",
  "light-gradient": "section-bg-light-gradient"
};

const paddingClasses: Record<SectionPadding, string> = {
  none: "",
  sm: "py-14 md:py-20",
  md: "py-20 md:py-22",
  lg: "py-24 md:py-30",
  xl: "py-30 md:py-34"
};

export function Section({
  id,
  className = "",
  background = "white",
  padding = "xl",
  container = true,
  children
}: SectionProps) {
  const classes = [bgClasses[background], paddingClasses[padding], className]
    .filter(Boolean)
    .join(" ");

  return (
    <section id={id} className={classes}>
      {container ? (
        <div className="mx-auto max-w-7xl px-4 sm:px-12 lg:px-16">{children}</div>
      ) : (
        children
      )}
    </section>
  );
}
