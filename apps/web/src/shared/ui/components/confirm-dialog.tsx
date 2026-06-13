"use client";

import { m } from "~/paraglide/messages";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "./dialog";
import { Button } from "./button";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: "default" | "destructive";
  isLoading?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
}

function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = m.common_cancel(),
  variant = "default",
  isLoading = false,
  onOpenChange,
  onConfirm
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 p-8 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">{title}</DialogTitle>
          {description && (
            <DialogDescription className="text-sm leading-6 text-popup-text-muted">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>

        <DialogFooter className="pt-2">
          <Button variant="outline-dark" onClick={() => onOpenChange(false)} disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "destructive" ? "destructive" : "light"}
            onClick={() => {
              void onConfirm();
            }}
            disabled={isLoading}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { ConfirmDialog };
