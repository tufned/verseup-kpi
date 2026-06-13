import type { CSSProperties, ReactNode } from "react";
import { cn } from "~/shared/lib/utils/cn";

type TopNoticeBarVariant = "info" | "success" | "warning" | "error";

interface TopNoticeBarProps {
  children: ReactNode;
  variant?: TopNoticeBarVariant;
  className?: string;
}

const TOP_NOTICE_BAR_STYLES: Record<TopNoticeBarVariant, CSSProperties> = {
  info: {
    backgroundColor: "color-mix(in oklab, var(--toast-info) 16%, white)",
    borderColor: "color-mix(in oklab, var(--toast-info) 34%, white)",
    color: "color-mix(in oklab, var(--toast-info) 62%, var(--foreground))"
  },
  success: {
    backgroundColor: "color-mix(in oklab, var(--toast-success) 16%, white)",
    borderColor: "color-mix(in oklab, var(--toast-success) 34%, white)",
    color: "color-mix(in oklab, var(--toast-success) 62%, var(--foreground))"
  },
  warning: {
    backgroundColor: "color-mix(in oklab, var(--toast-warning) 20%, white)",
    borderColor: "color-mix(in oklab, var(--toast-warning) 36%, white)",
    color: "color-mix(in oklab, var(--toast-warning) 70%, var(--foreground))"
  },
  error: {
    backgroundColor: "color-mix(in oklab, var(--toast-error) 16%, white)",
    borderColor: "color-mix(in oklab, var(--toast-error) 34%, white)",
    color: "color-mix(in oklab, var(--toast-error) 62%, var(--foreground))"
  }
};

export function TopNoticeBar({ children, variant = "info", className }: TopNoticeBarProps) {
  return (
    <div
      role={variant === "error" || variant === "warning" ? "alert" : "status"}
      aria-live="polite"
      className={cn("fixed inset-x-0 top-0 z-50 border-b backdrop-blur-xl", className)}
      style={TOP_NOTICE_BAR_STYLES[variant]}
    >
      <div className="mx-auto flex min-h-9 w-full max-w-screen-2xl items-center justify-center px-4">
        <p className="text-center text-xs font-medium sm:text-sm">{children}</p>
      </div>
    </div>
  );
}
