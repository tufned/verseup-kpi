"use client";

import { Copy01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useId, useState } from "react";
import { m } from "~/paraglide/messages";
import { Icon } from "./icon";
import { Button } from "./button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "./dialog";
import { Input } from "./input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

interface ProtectedConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  confirmationValue: string;
  cancelLabel?: string;
  variant?: "default" | "destructive";
  isLoading?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
}

function ProtectedConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  confirmationValue,
  cancelLabel = m.common_cancel(),
  variant = "default",
  isLoading = false,
  onOpenChange,
  onConfirm
}: ProtectedConfirmDialogProps) {
  const [confirmationInput, setConfirmationInput] = useState("");
  const inputId = useId();
  const isConfirmed = confirmationInput === confirmationValue;

  async function handleCopyConfirmationValue() {
    if (typeof window === "undefined") {
      return;
    }

    try {
      await window.navigator.clipboard.writeText(confirmationValue);
    } catch {
      return;
    }
  }

  useEffect(() => {
    if (!open) {
      setConfirmationInput("");
    }
  }, [open, confirmationValue]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 p-8 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">{title}</DialogTitle>
          <DialogDescription className="text-sm leading-6 text-popup-text-muted">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-2">
            <p className="text-sm leading-6 text-popup-text-muted">
              {m.protected_confirm_instruction()}
            </p>
            <div className="flex items-center gap-2 rounded-2xl bg-popup-muted px-3 py-2 corner-superellipse/1.25">
              <code className="min-w-0 flex-1 truncate text-sm font-semibold text-popup-foreground">
                {confirmationValue}
              </code>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost-dark"
                      size="icon-xs"
                      aria-label={m.protected_confirm_copy_value()}
                      disabled={isLoading}
                      onClick={() => {
                        void handleCopyConfirmationValue();
                      }}
                      className="shrink-0 text-popup-text-muted hover:text-popup-foreground"
                    >
                      <Icon icon={Copy01Icon} size={15} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top">{m.protected_confirm_copy_value()}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
          <Input
            id={inputId}
            variant="dark"
            value={confirmationInput}
            onChange={(event) => setConfirmationInput(event.target.value)}
            aria-label={m.protected_confirm_input_label()}
            placeholder={m.protected_confirm_input_placeholder()}
            disabled={isLoading}
            autoComplete="off"
          />
        </div>

        <DialogFooter className="pt-2">
          <Button variant="outline-dark" onClick={() => onOpenChange(false)} disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "destructive" ? "destructive" : "light"}
            onClick={() => {
              void onConfirm();
            }}
            disabled={isLoading || !isConfirmed}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { ProtectedConfirmDialog };
