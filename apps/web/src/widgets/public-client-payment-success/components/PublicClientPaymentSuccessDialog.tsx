import confetti from "canvas-confetti";
import { useEffect } from "react";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";

interface PublicClientPaymentSuccessDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

function fireConfettiBurst() {
  confetti({
    particleCount: 70,
    spread: 70,
    startVelocity: 28,
    origin: { y: 0.7 }
  });

  confetti({
    particleCount: 40,
    angle: 60,
    spread: 55,
    origin: { x: 0.15, y: 0.72 }
  });

  confetti({
    particleCount: 40,
    angle: 120,
    spread: 55,
    origin: { x: 0.85, y: 0.72 }
  });
}

export function PublicClientPaymentSuccessDialog({
  isOpen,
  onOpenChange
}: PublicClientPaymentSuccessDialogProps) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    fireConfettiBurst();
    const timeoutId = window.setTimeout(() => {
      fireConfettiBurst();
    }, 350);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 p-8 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">
            {m.payment_pending_title()}
          </DialogTitle>
          <DialogDescription className="text-sm leading-6 text-popup-text-muted">
            {m.payment_pending_description()}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="pt-2">
          <Button variant="light" onClick={() => onOpenChange(false)}>
            {m.common_close()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
