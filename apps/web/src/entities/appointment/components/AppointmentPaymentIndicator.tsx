import { MoneyNotFound03Icon } from "@hugeicons/core-free-icons";
import { m } from "~/paraglide/messages";
import { Icon } from "~/shared/ui/components/icon";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";
import type { AppointmentPaymentStatus } from "../types/appointment.types";

interface AppointmentPaymentIndicatorProps {
  paymentStatus: AppointmentPaymentStatus;
  className?: string;
}

export function AppointmentPaymentIndicator({
  paymentStatus,
  className
}: AppointmentPaymentIndicatorProps) {
  if (paymentStatus === "paid") {
    return null;
  }

  return (
    <TooltipProvider>
      <Tooltip delayDuration={500}>
        <TooltipTrigger asChild>
          <Icon
            icon={MoneyNotFound03Icon}
            size={18}
            aria-label={m.appointment_payment_unpaid()}
            className={`text-destructive ${className}`}
          />
        </TooltipTrigger>
        <TooltipContent side="bottom">{m.appointment_payment_unpaid()}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
