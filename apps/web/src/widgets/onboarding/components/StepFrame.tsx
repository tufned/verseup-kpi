import type { ReactNode } from "react";
import { AccentHeadline } from "~/shared/ui/components/accent-headline";

interface StepFrameProps {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}

export function StepFrame({ title, description, children, footer }: StepFrameProps) {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col">
      <div>
        <h2 className="max-w-3xl text-3xl font-semibold leading-[1.05] tracking-normal text-primary sm:text-4xl">
          <AccentHeadline text={title} />
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-text-secondary sm:text-base">
          {description}
        </p>
      </div>

      <div className="mt-12">
        <div className="space-y-7">{children}</div>

        <div className="mt-20 flex justify-center [&>button]:h-12 [&>button]:w-full [&>button]:text-base sm:[&>button]:h-14">
          {footer}
        </div>
      </div>
    </section>
  );
}
