import { m } from "~/paraglide/messages";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";

interface AppointmentUndoChargeDialogProps {
  isLoading: boolean;
  onConfirm: () => void | Promise<void>;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

export function AppointmentUndoChargeDialog({
  isLoading,
  onConfirm,
  onOpenChange,
  open
}: AppointmentUndoChargeDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      title={m.appointment_undo_charge_confirm_title()}
      description={m.appointment_undo_charge_confirm_description()}
      confirmLabel={m.appointment_action_undo_charge()}
      isLoading={isLoading}
      variant="destructive"
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
    />
  );
}
