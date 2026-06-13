import { CoinsDollarIcon } from "@hugeicons/core-free-icons";
import { m } from "~/paraglide/messages";
import { Icon } from "~/shared/ui/components/icon";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "~/shared/ui/components/tooltip";

export function AppointmentChargeIndicator() {
  return (
    <TooltipProvider>
      <Tooltip delayDuration={500}>
        <TooltipTrigger asChild>
          <Icon
            icon={CoinsDollarIcon}
            size={18}
            aria-label={m.appointment_charge_indicator_charged()}
          />
        </TooltipTrigger>
        <TooltipContent side="top">{m.appointment_charge_indicator_charged()}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
