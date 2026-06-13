import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { PaymentInstructionsEditor } from "~/features/payment";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { QuestionGroup } from "../QuestionGroup";
import { StepFrame } from "../StepFrame";

interface PaymentsStepProps {
  paymentInstructions: string;
  isSavingPayments: boolean;
  onPaymentInstructionsChange: (value: string) => void;
  onContinue: () => void | Promise<void>;
}

export function PaymentsStep({
  paymentInstructions,
  isSavingPayments,
  onPaymentInstructionsChange,
  onContinue
}: PaymentsStepProps) {
  return (
    <StepFrame
      title={m.onboarding_payments_title()}
      description={m.onboarding_payments_description()}
      footer={
        <Button
          type="button"
          onClick={() => {
            void onContinue();
          }}
          disabled={isSavingPayments}
        >
          {isSavingPayments ? m.common_saving() : m.onboarding_continue()}
          <Icon icon={ArrowRight01Icon} size={16} />
        </Button>
      }
    >
      <QuestionGroup
        title={m.settings_payment_instructions_title()}
        description={m.settings_payment_instructions_description()}
      >
        <div className="grid gap-5">
          <PaymentInstructionsEditor
            idPrefix="onboarding-payment-instructions"
            value={paymentInstructions}
            onChange={onPaymentInstructionsChange}
          />
        </div>
      </QuestionGroup>
    </StepFrame>
  );
}
