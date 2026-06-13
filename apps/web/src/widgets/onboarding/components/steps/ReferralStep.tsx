import {
  AiBrain01Icon,
  ArrowRight01Icon,
  Facebook01Icon,
  GlobalSearchIcon,
  InstagramIcon,
  Megaphone01Icon,
  MessageQuestionIcon,
  TelegramIcon,
  ThreadsIcon,
  TiktokIcon,
  UserMultipleIcon,
  YoutubeIcon
} from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { Button } from "~/shared/ui/components/button";
import { Icon, type IconSvgElement } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import { QuestionGroup } from "../QuestionGroup";
import { StepFrame } from "../StepFrame";

interface ReferralStepProps {
  referralSource: string;
  isSavingReferralSource: boolean;
  canSaveReferralSource: boolean;
  onReferralSourceChange: (value: string) => void;
  onContinue: () => void | Promise<void>;
}

interface ReferralOption {
  value: string;
  label: string;
  icon: IconSvgElement;
}

export function ReferralStep({
  referralSource,
  isSavingReferralSource,
  canSaveReferralSource,
  onReferralSourceChange,
  onContinue
}: ReferralStepProps) {
  const options: ReferralOption[] = [
    {
      value: "instagram",
      label: m.onboarding_referral_option_instagram(),
      icon: InstagramIcon
    },
    {
      value: "threads",
      label: m.onboarding_referral_option_threads(),
      icon: ThreadsIcon
    },
    {
      value: "tiktok",
      label: m.onboarding_referral_option_tiktok(),
      icon: TiktokIcon
    },
    {
      value: "youtube",
      label: m.onboarding_referral_option_youtube(),
      icon: YoutubeIcon
    },
    {
      value: "telegram",
      label: m.onboarding_referral_option_telegram(),
      icon: TelegramIcon
    },
    {
      value: "facebook",
      label: m.onboarding_referral_option_facebook(),
      icon: Facebook01Icon
    },
    {
      value: "friend_or_colleague",
      label: m.onboarding_referral_option_friend(),
      icon: UserMultipleIcon
    },
    {
      value: "google_search",
      label: m.onboarding_referral_option_google(),
      icon: GlobalSearchIcon
    },
    {
      value: "ai_tool",
      label: m.onboarding_referral_option_ai(),
      icon: AiBrain01Icon
    },
    {
      value: "verseup_team",
      label: m.onboarding_referral_option_verseup(),
      icon: Megaphone01Icon
    }
  ];
  const predefinedValues = new Set(options.map((option) => option.value));
  const isCustomValue = referralSource.length > 0 && !predefinedValues.has(referralSource);
  const [isCustomMode, setIsCustomMode] = useState(isCustomValue);

  useEffect(() => {
    if (isCustomValue) {
      setIsCustomMode(true);
    }
  }, [isCustomValue]);

  return (
    <StepFrame
      title={m.onboarding_referral_title()}
      description={m.onboarding_referral_description()}
      footer={
        <Button
          type="button"
          onClick={() => {
            void onContinue();
          }}
          disabled={!canSaveReferralSource || isSavingReferralSource}
        >
          {isSavingReferralSource ? m.common_saving() : m.onboarding_continue()}
          <Icon icon={ArrowRight01Icon} size={16} />
        </Button>
      }
    >
      <QuestionGroup title={m.onboarding_referral_question_title()}>
        <div className="grid gap-3 sm:grid-cols-2">
          {options.map((option) => {
            const isSelected = referralSource === option.value && !isCustomMode;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                className={cn(
                  "flex min-h-16 cursor-pointer items-center gap-2 rounded-3xl bg-background-secondary px-4 py-3 text-left transition-colors corner-superellipse/1.25 hover:bg-background-secondary-hover",
                  isSelected && "border-primary bg-primary text-primary-foreground hover:bg-primary"
                )}
                onClick={() => {
                  setIsCustomMode(false);
                  onReferralSourceChange(option.value);
                }}
              >
                <span
                  className={cn(
                    "grid size-10 shrink-0 place-items-center text-foreground corner-superellipse/1.125",
                    isSelected && "text-primary-foreground"
                  )}
                >
                  <Icon icon={option.icon} size={26} />
                </span>
                <span className="text-sm leading-5 font-semibold">{option.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            aria-pressed={isCustomMode}
            className={cn(
              "flex min-h-16 cursor-pointer items-center gap-3 rounded-3xl bg-background-secondary px-4 py-3 text-left transition-colors corner-superellipse/1.25 hover:bg-background-secondary-hover",
              isCustomMode && "bg-primary text-primary-foreground hover:bg-primary"
            )}
            onClick={() => {
              setIsCustomMode(true);
              if (predefinedValues.has(referralSource)) {
                onReferralSourceChange("");
              }
            }}
          >
            <span
              className={cn(
                "grid size-10 shrink-0 place-items-center corner-superellipse/1.125",
                isCustomMode && "text-primary-foreground"
              )}
            >
              <Icon icon={MessageQuestionIcon} size={26} />
            </span>
            <span className="text-sm leading-5 font-semibold">
              {m.onboarding_referral_option_other()}
            </span>
          </button>
        </div>

        {isCustomMode ? (
          <div className="mt-4">
            <Input
              value={predefinedValues.has(referralSource) ? "" : referralSource}
              maxLength={255}
              className="h-12"
              placeholder={m.onboarding_referral_other_placeholder()}
              onChange={(event) => onReferralSourceChange(event.target.value)}
            />
          </div>
        ) : null}
      </QuestionGroup>
    </StepFrame>
  );
}
