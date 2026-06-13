import { ArrowRight01Icon, Delete02Icon, ImageUploadIcon } from "@hugeicons/core-free-icons";
import type { ChangeEvent, RefObject } from "react";
import { UserAvatar } from "~/entities/user";
import type { SocialFieldDefinition } from "~/entities/user/types/user.types";
import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import { Textarea } from "~/shared/ui/components/textarea";
import type { SocialValues } from "../../model/types";
import { QuestionGroup } from "../QuestionGroup";
import { StepFrame } from "../StepFrame";

interface ProfileStepProps {
  profileDisplayName: string;
  profileBio: string;
  profilePublicSlug: string;
  profileAvatarUrl: string | null;
  socialFields: readonly SocialFieldDefinition[];
  socialValues: SocialValues;
  avatarInputRef: RefObject<HTMLInputElement | null>;
  avatarError: string | null;
  isProcessingAvatar: boolean;
  isSavingProfile: boolean;
  canSaveProfile: boolean;
  onAvatarFileChange: (event: ChangeEvent<HTMLInputElement>) => void | Promise<void>;
  onAvatarDelete: () => void;
  onDisplayNameChange: (value: string) => void;
  onBioChange: (value: string) => void;
  onPublicSlugChange: (value: string) => void;
  onSocialValueChange: (key: keyof SocialValues, value: string) => void;
  onContinue: () => void | Promise<void>;
}

export function ProfileStep({
  profileDisplayName,
  profileBio,
  profilePublicSlug,
  profileAvatarUrl,
  socialFields,
  socialValues,
  avatarInputRef,
  avatarError,
  isProcessingAvatar,
  isSavingProfile,
  canSaveProfile,
  onAvatarFileChange,
  onAvatarDelete,
  onDisplayNameChange,
  onBioChange,
  onPublicSlugChange,
  onSocialValueChange,
  onContinue
}: ProfileStepProps) {
  return (
    <StepFrame
      title={m.onboarding_profile_title()}
      description={m.onboarding_profile_description()}
      footer={
        <Button
          type="button"
          onClick={() => {
            void onContinue();
          }}
          disabled={!canSaveProfile || isSavingProfile || isProcessingAvatar}
        >
          {isSavingProfile || isProcessingAvatar ? m.common_saving() : m.onboarding_continue()}
          <Icon icon={ArrowRight01Icon} size={16} />
        </Button>
      }
    >
      <QuestionGroup title={m.onboarding_profile_answer_title()}>
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center gap-4 rounded-[28px] bg-background-secondary px-5 py-5 corner-superellipse/1.5">
            <UserAvatar
              avatarUrl={profileAvatarUrl}
              name={profileDisplayName}
              className="size-24 text-2xl"
            />
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <p className="text-sm font-semibold text-foreground">{m.profile_photo_title()}</p>
                <p className="mt-1 text-sm leading-6 text-text-secondary">
                  {m.profile_photo_hint()}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(event) => {
                    void onAvatarFileChange(event);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSavingProfile || isProcessingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                >
                  <Icon icon={ImageUploadIcon} size={16} />
                  {m.profile_photo_change()}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isSavingProfile || isProcessingAvatar || !profileAvatarUrl}
                  onClick={onAvatarDelete}
                >
                  <Icon icon={Delete02Icon} size={16} />
                  {m.common_remove()}
                </Button>
              </div>

              {avatarError ? (
                <p role="alert" className="text-sm leading-6 text-destructive">
                  {avatarError}
                </p>
              ) : null}
            </div>
          </div>

          <Input
            label={m.common_name()}
            placeholder={m.onboarding_profile_name_placeholder()}
            value={profileDisplayName}
            onChange={(event) => onDisplayNameChange(event.target.value)}
          />

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-foreground">
              {m.common_bio()}
            </span>
            <Textarea
              className="min-h-28"
              placeholder={m.onboarding_profile_bio_placeholder()}
              value={profileBio}
              onChange={(event) => onBioChange(event.target.value)}
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-foreground">
              {m.common_link()}
            </span>
            <div className="flex h-11 items-center rounded-[16px] border border-input bg-background-secondary px-4 corner-superellipse/1.125">
              <span className="shrink-0 text-sm text-text-secondary">verseup.co/me/</span>
              <input
                value={profilePublicSlug}
                onChange={(event) => onPublicSlugChange(event.target.value)}
                className="h-full min-w-0 flex-1 bg-transparent pl-2 text-sm text-foreground outline-none"
              />
            </div>
          </label>
        </div>
      </QuestionGroup>

      <QuestionGroup
        title={m.profile_socials_title()}
        description={m.onboarding_socials_description()}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {socialFields.map((field) => (
            <label key={field.key} className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-[16px] bg-background-secondary text-foreground corner-superellipse/1.125">
                <Icon icon={field.icon} size={22} />
              </span>
              <Input
                value={socialValues[field.key]}
                maxLength={64}
                placeholder={field.placeholder}
                onChange={(event) => onSocialValueChange(field.key, event.target.value)}
              />
            </label>
          ))}
        </div>
      </QuestionGroup>
    </StepFrame>
  );
}
