import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import { QuestionGroup } from "../QuestionGroup";
import { StepFrame } from "../StepFrame";

interface CancellationStepProps {
  cancellationPolicyHours: string;
  isSavingPayments: boolean;
  onCancellationPolicyHoursChange: (value: string) => void;
  onContinue: () => void | Promise<void>;
}

export function CancellationStep({
  cancellationPolicyHours,
  isSavingPayments,
  onCancellationPolicyHoursChange,
  onContinue
}: CancellationStepProps) {
  return (
    <StepFrame
      title={m.onboarding_cancellation_title()}
      description={m.onboarding_cancellation_description()}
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
        title={m.settings_cancellation_policy_title()}
        description={m.onboarding_cancellation_answer_description()}
      >
        <Input
          type="number"
          min="0"
          step="1"
          placeholder={m.settings_cancellation_policy_placeholder()}
          value={cancellationPolicyHours}
          onChange={(event) => onCancellationPolicyHoursChange(event.target.value)}
          suffix={m.settings_hours_suffix()}
        />
      </QuestionGroup>
    </StepFrame>
  );
}
