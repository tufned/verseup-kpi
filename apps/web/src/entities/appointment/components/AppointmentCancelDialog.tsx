import { useEffect, useState } from "react";
import { m } from "~/paraglide/messages";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";
import { Button } from "~/shared/ui/components/button";
import { Textarea } from "~/shared/ui/components/textarea";
import CancellationPolicyNotice from "./appointment-reschedule-dialog/CancellationPolicyNotice";

interface AppointmentCancelDialogProps {
  cancellationPolicyHours: number | null;
  cancellationPolicyMode?: "manual" | "auto";
  isLoading: boolean;
  isCancellationPolicyApplied: boolean;
  onConfirm: (options: {
    applyCancellationPolicy?: boolean;
    clientCancellationComment?: string | null;
  }) => void | Promise<void>;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  shouldOfferCancellationPolicy: boolean;
  showCommentField?: boolean;
}

export function AppointmentCancelDialog({
  cancellationPolicyHours,
  cancellationPolicyMode = "manual",
  isLoading,
  isCancellationPolicyApplied,
  onConfirm,
  onOpenChange,
  open,
  shouldOfferCancellationPolicy,
  showCommentField = false
}: AppointmentCancelDialogProps) {
  const isAutomaticPolicyMode = cancellationPolicyMode === "auto";
  const defaultApplyCancellationPolicy =
    isCancellationPolicyApplied || shouldOfferCancellationPolicy;
  const [applyCancellationPolicy, setApplyCancellationPolicy] = useState(
    defaultApplyCancellationPolicy
  );
  const [cancellationComment, setCancellationComment] = useState("");
  const dialogTitle = getCancelDialogTitle({
    isAutomaticPolicyMode,
    isCancellationPolicyApplied,
    shouldOfferCancellationPolicy
  });
  const dialogDescription = m.appointment_cancel_confirm_short_description();
  const confirmLabel =
    !isAutomaticPolicyMode && (shouldOfferCancellationPolicy || isCancellationPolicyApplied)
      ? applyCancellationPolicy
        ? m.appointment_cancel_with_policy_action()
        : m.appointment_cancel_without_policy_action()
      : m.appointment_cancel_confirm_action();

  useEffect(() => {
    if (!open) {
      return;
    }

    setApplyCancellationPolicy(defaultApplyCancellationPolicy);
    setCancellationComment("");
  }, [defaultApplyCancellationPolicy, open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 p-8 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">
            {dialogTitle}
          </DialogTitle>
          <DialogDescription className="text-sm leading-6 text-popup-text-muted">
            {dialogDescription}
          </DialogDescription>
        </DialogHeader>

        <CancellationPolicyNotice
          allowAppliedPolicyToggle={!isAutomaticPolicyMode}
          applyCancellationPolicy={applyCancellationPolicy}
          cancellationPolicyApplied={isCancellationPolicyApplied}
          cancellationPolicyHours={cancellationPolicyHours}
          copy="cancel"
          onApplyCancellationPolicyChange={setApplyCancellationPolicy}
          readOnly={isAutomaticPolicyMode}
          shouldOfferCancellationPolicy={shouldOfferCancellationPolicy}
        />

        {showCommentField && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-popup-text-muted">
              {m.appointment_reschedule_comment_label()}
            </label>
            <Textarea
              variant="dark"
              maxLength={10_000}
              className="min-h-24"
              autoFocus={false}
              placeholder={m.appointment_reschedule_comment_placeholder()}
              value={cancellationComment}
              onChange={(event) => setCancellationComment(event.target.value)}
            />
          </div>
        )}

        <DialogFooter className="pt-2">
          <Button variant="outline-dark" onClick={() => onOpenChange(false)} disabled={isLoading}>
            {m.common_close()}
          </Button>
          <Button
            variant={
              !isAutomaticPolicyMode &&
              (shouldOfferCancellationPolicy || isCancellationPolicyApplied) &&
              applyCancellationPolicy
                ? "destructive"
                : "light"
            }
            onClick={() => {
              const trimmedComment = cancellationComment.trim();

              void onConfirm({
                ...(isAutomaticPolicyMode ? {} : { applyCancellationPolicy }),
                ...(showCommentField
                  ? { clientCancellationComment: trimmedComment.length > 0 ? trimmedComment : null }
                  : {})
              });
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

function getCancelDialogTitle({
  isAutomaticPolicyMode,
  isCancellationPolicyApplied,
  shouldOfferCancellationPolicy
}: {
  isAutomaticPolicyMode: boolean;
  isCancellationPolicyApplied: boolean;
  shouldOfferCancellationPolicy: boolean;
}) {
  if (isAutomaticPolicyMode) {
    return m.appointment_cancel_confirm_title();
  }

  if (isCancellationPolicyApplied) {
    return m.appointment_cancel_existing_policy_dialog_title();
  }

  if (shouldOfferCancellationPolicy) {
    return m.appointment_cancel_policy_dialog_title();
  }

  return m.appointment_cancel_no_policy_dialog_title();
}
