import { useEffect, useRef } from "react";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import type { AppointmentDetailTopicController } from "../model/appointment-detail.types";

interface AppointmentTopicEditorProps {
  controller: AppointmentDetailTopicController;
}

export function AppointmentTopicEditor({ controller }: AppointmentTopicEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { value, readonly, handleChange } = controller;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [value]);

  if (readonly) {
    return (
      <h1
        className={cn(
          "text-3xl leading-tight font-semibold tracking-tight md:text-4xl",
          value ? "text-primary" : "text-text-tertiary"
        )}
      >
        {value || m.appointment_detail_topic_placeholder()}
      </h1>
    );
  }

  return (
    <div className="relative">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(event) => handleChange(event.target.value)}
        placeholder={m.appointment_detail_topic_placeholder()}
        rows={1}
        spellCheck={false}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
        className={cn(
          "w-full resize-none overflow-hidden border-none bg-transparent p-0 outline-none",
          "text-2xl leading-tight font-semibold tracking-tight text-primary md:text-3xl",
          "placeholder:text-text-tertiary",
          "transition-colors hover:text-primary",
          "-mx-1 px-1 rounded-md focus:bg-background-secondary/40"
        )}
      />
    </div>
  );
}
