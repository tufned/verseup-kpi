import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import type { WorkingHourDto } from "@verseup/core";
import { WorkingHoursEditor } from "~/entities/user";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { TimeZoneSelect } from "~/shared/ui/components/time-zone-select";
import { QuestionGroup } from "../QuestionGroup";
import { StepFrame } from "../StepFrame";

interface ScheduleStepProps {
  workingHours: WorkingHourDto[];
  timeZone: string;
  isSavingSchedule: boolean;
  onWorkingHoursChange: (workingHours: WorkingHourDto[]) => void;
  onTimeZoneChange: (timeZone: string) => void;
  onContinue: () => void | Promise<void>;
}

export function ScheduleStep({
  workingHours,
  timeZone,
  isSavingSchedule,
  onWorkingHoursChange,
  onTimeZoneChange,
  onContinue
}: ScheduleStepProps) {
  return (
    <StepFrame
      title={m.onboarding_schedule_title()}
      description={m.onboarding_schedule_description()}
      footer={
        <Button
          type="button"
          onClick={() => {
            void onContinue();
          }}
          disabled={workingHours.length === 0 || isSavingSchedule}
        >
          {isSavingSchedule ? m.common_saving() : m.onboarding_continue()}
          <Icon icon={ArrowRight01Icon} size={16} />
        </Button>
      }
    >
      <QuestionGroup
        title={m.settings_working_hours_title()}
        description={m.settings_working_hours_description()}
      >
        <div className="grid gap-5">
          <TimeZoneSelect value={timeZone} onValueChange={onTimeZoneChange} className="max-w-md" />
          <WorkingHoursEditor value={workingHours} onChange={onWorkingHoursChange} />
        </div>
      </QuestionGroup>
    </StepFrame>
  );
}
