import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Textarea } from "~/shared/ui/components/textarea";
import { useEffect, useRef } from "react";

interface AutosaveNoteFieldProps {
  value: string;
  placeholder: string;
  isSaving: boolean;
  onChange: (value: string) => void;
  containerClassName?: string;
  textareaClassName?: string;
}

export function AutosaveNoteField({
  value,
  placeholder,
  isSaving,
  onChange,
  containerClassName,
  textareaClassName
}: AutosaveNoteFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [value]);

  return (
    <div className={cn("relative", containerClassName)}>
      <Textarea
        ref={textareaRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={cn(
          "resize-none rounded-2xl border-none! bg-transparent text-base leading-relaxed font-medium text-primary outline-none ring-0! transition-all placeholder:text-text-secondary focus:bg-transparent min-h-[220px] overflow-hidden",
          textareaClassName
        )}
      />
      {isSaving && (
        <p className="absolute right-2 bottom-2 text-xs text-text-secondary">{m.common_saving()}</p>
      )}
    </div>
  );
}
