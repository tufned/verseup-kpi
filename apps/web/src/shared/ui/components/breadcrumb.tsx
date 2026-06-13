import * as React from "react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "./icon";

function Breadcrumb({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn("flex items-center text-sm text-text-secondary", className)}
      {...props}
    />
  );
}

function BreadcrumbList({ className, ...props }: React.ComponentProps<"ol">) {
  return <ol className={cn("flex flex-wrap items-center gap-1.5", className)} {...props} />;
}

function BreadcrumbItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li className={cn("inline-flex items-center", className)} {...props} />;
}

function BreadcrumbLink({
  className,
  ...props
}: React.ComponentProps<"a"> & { asChild?: boolean }) {
  const { asChild, children, ...rest } = props as React.ComponentProps<"a"> & {
    asChild?: boolean;
    children?: React.ReactNode;
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<{ className?: string }>, {
      className: cn(
        "inline-flex items-center rounded-full px-2 py-0.5 transition-colors hover:bg-background-secondary-hover hover:text-primary corner-superellipse/1",
        (children as React.ReactElement<{ className?: string }>).props.className,
        className
      )
    });
  }

  return (
    <a
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 transition-colors hover:bg-background-secondary-hover hover:text-primary corner-superellipse/1",
        className
      )}
      {...rest}
    >
      {children}
    </a>
  );
}

function BreadcrumbPage({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-current="page"
      className={cn("inline-flex items-center px-2 py-0.5 font-medium text-primary", className)}
      {...props}
    />
  );
}

function BreadcrumbSeparator({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      role="presentation"
      aria-hidden="true"
      className={cn("inline-flex items-center text-text-tertiary", className)}
      {...props}
    >
      <Icon icon={ArrowRight01Icon} size={14} />
    </li>
  );
}

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator
};
