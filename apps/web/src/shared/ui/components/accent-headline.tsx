import type { ReactNode } from "react";

/**
 * Parses a headline string with [[accent]] markers and returns React nodes
 * with marked words wrapped in <span className="headline-font-accent">.
 *
 * Example: "Powered by [[simplicity.]]" → ["Powered by ", <span>simplicity.</span>]
 */
function accentHeadline(text: string, className?: string): ReactNode[] {
  const parts = text.split(/(\[\[.*?\]\])/g);
  return parts.map((part, i) => {
    if (part.startsWith("[[") && part.endsWith("]]")) {
      return (
        <span key={i} className={"headline-font-accent " + (className || "")}>
          {part.slice(2, -2)}
        </span>
      );
    }
    return part;
  });
}

interface AccentHeadlineProps {
  text: string;
  className?: string;
}

export function AccentHeadline({ text, className }: AccentHeadlineProps) {
  return <>{accentHeadline(text, className)}</>;
}
