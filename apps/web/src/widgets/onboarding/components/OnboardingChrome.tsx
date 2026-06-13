import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { LANGUAGE } from "@verseup/core";
import { m } from "~/paraglide/messages";
import { Icon } from "~/shared/ui/components/icon";
import { Logo } from "~/shared/ui/components/logo";
import { Progress } from "~/shared/ui/components/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";

interface OnboardingProgressProps {
  currentStepIndex: number;
  progressValue: number;
  onBack: () => void;
}

interface OnboardingHeaderProps {
  language: LANGUAGE;
  isSavingLanguage: boolean;
  onLanguageChange: (language: LANGUAGE) => void | Promise<void>;
  progress: OnboardingProgressProps;
}

export function OnboardingHeader({
  language,
  isSavingLanguage,
  onLanguageChange,
  progress
}: OnboardingHeaderProps) {
  return (
    <header className="bg-background px-5 py-7">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <Logo icon className="h-8" />
        <Select
          value={language}
          onValueChange={(nextLanguage) => {
            void onLanguageChange(nextLanguage as LANGUAGE);
          }}
          disabled={isSavingLanguage}
        >
          <SelectTrigger className="w-40 bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={LANGUAGE.EN}>{m.client_page_settings_language_en()}</SelectItem>
            <SelectItem value={LANGUAGE.UK}>{m.client_page_settings_language_uk()}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <OnboardingProgress {...progress} />
    </header>
  );
}

export function OnboardingProgress({
  currentStepIndex,
  progressValue,
  onBack
}: OnboardingProgressProps) {
  return (
    <div className="mx-auto flex max-w-4xl items-center gap-7 px-5 pt-10">
      {currentStepIndex > 0 && (
        <button
          type="button"
          className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full border border-input bg-background text-foreground transition-colors hover:bg-background-secondary corner-superellipse/1.5"
          aria-label={m.common_back()}
          onClick={onBack}
        >
          <Icon icon={ArrowLeft01Icon} size={24} />
        </button>
      )}

      <Progress
        value={progressValue}
        className="h-2 bg-accent/10 **:data-[slot=progress-indicator]:bg-text-accent"
      />
    </div>
  );
}
