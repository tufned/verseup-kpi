import { useState } from "react";
import { ArrowDown01Icon, LockPasswordIcon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { cn } from "~/shared/lib/utils/cn";
import { Icon } from "~/shared/ui/components/icon";
import { SimpleNoteEditor } from "./SimpleNoteEditor";

interface PrivateNotePanelProps {
  value: string;
  isSaving: boolean;
  onChange: (value: string) => void;
  label: string;
  addLabel: string;
  placeholder: string;
  className?: string;
  textareaClassName?: string;
}

export function PrivateNotePanel({
  value,
  isSaving,
  onChange,
  label,
  addLabel,
  placeholder,
  className,
  textareaClassName
}: PrivateNotePanelProps) {
  const hasPrivateContent = value.trim().length > 0;
  const [privateExpanded, setPrivateExpanded] = useState(hasPrivateContent);
  const isPrivateOpen = privateExpanded || hasPrivateContent;

  return (
    <section
      className={cn(
        "group/private rounded-[28px] border border-dashed border-border bg-background-secondary/40 transition-colors corner-superellipse/1.5",
        isPrivateOpen && "border-solid border-border bg-background-secondary/70",
        className
      )}
    >
      <button
        type="button"
        onClick={() => setPrivateExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left"
        aria-expanded={isPrivateOpen}
      >
        <span className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.14em] text-text-tertiary uppercase">
          <span className="grid size-7 place-items-center rounded-full bg-background text-text-secondary corner-superellipse/1.5">
            <Icon icon={LockPasswordIcon} size={14} />
          </span>
          {label}
          {hasPrivateContent && (
            <span className="ml-1 size-1.5 rounded-full bg-text-accent" aria-hidden />
          )}
        </span>
        <span className="flex items-center gap-2 text-xs font-medium text-text-secondary">
          {!isPrivateOpen && !hasPrivateContent && (
            <span className="hidden items-center gap-1 sm:flex">
              <Icon icon={PencilEdit02Icon} size={12} />
              {addLabel}
            </span>
          )}
          <Icon
            icon={ArrowDown01Icon}
            size={16}
            className={cn(
              "text-text-tertiary transition-transform duration-300",
              isPrivateOpen && "rotate-180"
            )}
          />
        </span>
      </button>

      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-out",
          isPrivateOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div className="overflow-hidden">
          <div className="px-5 pb-4">
            <SimpleNoteEditor
              value={value}
              isSaving={isSaving}
              onChange={onChange}
              placeholder={placeholder}
              containerClassName="w-full"
              editorClassName="text-[15px] leading-7"
              minHeightClassName={cn("min-h-[120px]", textareaClassName)}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
