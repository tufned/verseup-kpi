import * as React from "react";
import { cn } from "~/shared/lib/utils/cn";

interface InputProps extends React.ComponentProps<"input"> {
  variant?: "default" | "dark";
  label?: React.ReactNode;
  labelClassName?: string;
  containerClassName?: string;
  suffix?: React.ReactNode;
  suffixClassName?: string;
}

function Input({
  className,
  type,
  variant = "default",
  label,
  labelClassName,
  containerClassName,
  suffix,
  suffixClassName,
  ...props
}: InputProps) {
  const inputElement = (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-foreground placeholder:text-text-tertiary selection:bg-primary selection:text-primary-foreground dark:bg-input/30 h-9 w-full min-w-0 rounded-[16px] corner-superellipse/1.125 px-3 py-1 text-base transition-[color] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm bg-background-secondary border border-input",
        "focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-accent",
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        variant === "dark" &&
          "bg-popup-muted text-popup-foreground border-none placeholder:text-popup-text-muted",
        suffix && "pr-12",
        className
      )}
      {...props}
    />
  );
  const input = suffix ? (
    <div className="relative">
      {inputElement}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-medium text-muted-foreground",
          variant === "dark" && "text-popup-text-muted",
          suffixClassName
        )}
      >
        {suffix}
      </span>
    </div>
  ) : (
    inputElement
  );

  if (!label) {
    return input;
  }

  return (
    <label className={cn("block", containerClassName)}>
      <span className={cn("mb-2 block text-sm font-semibold text-foreground", labelClassName)}>
        {label}
      </span>
      {input}
    </label>
  );
}

export { Input };
