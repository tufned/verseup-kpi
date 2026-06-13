import * as React from "react";
import { cn } from "~/shared/lib/utils/cn";

interface TextareaProps extends React.ComponentProps<"textarea"> {
  variant?: "default" | "dark";
}

function Textarea({ className, variant = "default", ...props }: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "file:text-foreground placeholder:text-muted-foreground selection:bg-accent-secondary-color/15 selection:text-accent-secondary-color min-h-28 w-full rounded-[22px] corner-superellipse/1.125 border border-input bg-background-secondary px-4 py-3 text-base transition-[color] outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-accent",
        "aria-invalid:ring-destructive/20 aria-invalid:border-destructive",
        variant === "dark" &&
          "bg-popup-muted text-popup-foreground border-none placeholder:text-popup-text-muted",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
