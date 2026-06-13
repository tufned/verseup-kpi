import { useState } from "react";
import { toast } from "sonner";
import { Comment01Icon } from "@hugeicons/core-free-icons";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";
import apiClient from "~/shared/lib/api-client";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";
import { Textarea } from "~/shared/ui/components/textarea";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";

interface SidebarFeedbackPopoverProps {
  collapsed?: boolean;
}

export function SidebarFeedbackPopover({ collapsed = false }: SidebarFeedbackPopoverProps) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const trimmed = message.trim();
  const canSubmit = trimmed.length > 0 && !submitting;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    try {
      await apiClient.post(API_ROUTES.feedback.root, { message: trimmed });
      toast.success(m.sidebar_feedback_success());
      setMessage("");
      setOpen(false);
    } catch {
      toast.error(m.sidebar_feedback_error());
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={m.sidebar_feedback_button()}
          className={cn(
            collapsed
              ? "rounded-lg p-2.5 text-text-secondary transition-colors corner-superellipse/1.25 hover:bg-background-secondary hover:text-foreground cursor-pointer"
              : "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-text-secondary transition-colors corner-superellipse/1.25 hover:bg-background-secondary hover:text-foreground cursor-pointer",
            open && "bg-background-secondary text-foreground"
          )}
        >
          <Icon icon={Comment01Icon} size={collapsed ? 20 : 18} />
          {!collapsed && <span className="flex-1 text-left">{m.sidebar_feedback_button()}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side={collapsed ? "right" : "top"}
        align={collapsed ? "end" : "start"}
        sideOffset={collapsed ? 26 : 14}
        collisionPadding={16}
        className="w-[320px] p-4"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <p className="text-base font-semibold text-popup-foreground">
              {m.sidebar_feedback_title()}
            </p>
            <p className="mt-1 text-sm text-popup-text-muted">{m.sidebar_feedback_description()}</p>
          </div>
          <Textarea
            variant="dark"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={m.sidebar_feedback_placeholder()}
            maxLength={5000}
            autoFocus
            className="min-h-32"
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={!canSubmit}>
              {submitting ? m.sidebar_feedback_sending() : m.sidebar_feedback_submit()}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
