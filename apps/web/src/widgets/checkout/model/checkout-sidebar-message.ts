import { m } from "~/paraglide/messages";
import type { CheckoutFlowStep } from "../types";

interface SidebarMessageParams {
  isClientFlow: boolean;
  step: CheckoutFlowStep;
  hasPaymentInstructions: boolean;
  isFree: boolean;
  confirmError: string | null;
  isPlaceholderSubmitted: boolean;
}

export function resolveSidebarMessage({
  isClientFlow,
  step,
  hasPaymentInstructions,
  isFree,
  confirmError,
  isPlaceholderSubmitted
}: SidebarMessageParams): string {
  if (!isClientFlow) {
    return isPlaceholderSubmitted ? m.payment_submit_success() : m.payment_submit_description();
  }

  if (step === "form") {
    if (isFree) {
      return m.payment_free_description();
    }

    return hasPaymentInstructions ? m.payment_form_description() : m.payment_missing_instructions();
  }

  return confirmError || m.payment_details_description();
}
