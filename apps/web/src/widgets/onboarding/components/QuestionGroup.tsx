import type { ReactNode } from "react";

interface QuestionGroupProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function QuestionGroup({ title, description, children }: QuestionGroupProps) {
  return (
    <section>
      <div className="mb-5">
        <h3 className="text-xl font-semibold leading-7 text-foreground">{title}</h3>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary">{description}</p>
        ) : null}
      </div>

      {children}
    </section>
  );
}
