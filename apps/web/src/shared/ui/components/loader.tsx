import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "~/shared/lib/utils/cn";

const loaderVariants = cva("rounded-full border-2 border-input border-t-foreground animate-spin", {
  variants: {
    size: {
      sm: "size-4",
      default: "size-6",
      lg: "size-8"
    }
  },
  defaultVariants: {
    size: "default"
  }
});

function Loader({
  className,
  label,
  pulse = false,
  size,
  ...props
}: ComponentProps<"div"> &
  VariantProps<typeof loaderVariants> & {
    label?: string;
    pulse?: boolean;
  }) {
  return (
    <div
      data-slot="loader"
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        "inline-flex items-center justify-center text-text-secondary",
        pulse && "animate-pulse",
        className
      )}
      {...props}
    >
      <div className={cn(loaderVariants({ size }))} />
      {label && <span className="sr-only">{label}</span>}
    </div>
  );
}

export { Loader };
