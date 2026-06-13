import type { UserDto } from "@verseup/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { Delete02Icon, ImageUploadIcon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { m } from "~/paraglide/messages";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import { Textarea } from "~/shared/ui/components/textarea";
import { publicProfileFormSchema } from "../validations/public-profile-form.schema";
import { getPublicProfileFormValues, saveMyProfile } from "../service/user.service";
import type { PublicProfileFormValues } from "../types/user.types";
import { getSocialFields } from "../utils/user.utils";
import {
  AVATAR_ACCEPTED_TYPES,
  AVATAR_MAX_FILE_SIZE,
  createAvatarDataUrl
} from "../lib/avatar-image";
import { UserAvatar } from "./UserAvatar";

interface PublicProfileSettingsFormProps {
  profile: UserDto;
  onProfileSaved: (profile: UserDto) => void;
  onPublicSlugChange: (value: string) => void;
}

export function PublicProfileSettingsForm({
  profile,
  onProfileSaved,
  onPublicSlugChange
}: PublicProfileSettingsFormProps) {
  const socialFields = getSocialFields();
  const [isSaving, setIsSaving] = useState(false);
  const [isProcessingAvatar, setIsProcessingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const defaultValues = useMemo(() => getPublicProfileFormValues(profile), [profile]);
  const {
    control,
    formState: { errors, isValid },
    handleSubmit,
    register,
    reset,
    setValue
  } = useForm<PublicProfileFormValues>({
    resolver: zodResolver(publicProfileFormSchema),
    mode: "onChange",
    defaultValues
  });

  const publicSlug = useWatch({
    control,
    name: "publicSlug"
  });
  const avatarUrl = useWatch({
    control,
    name: "avatarUrl"
  });
  useEffect(() => {
    reset(defaultValues);
    setAvatarError(null);
  }, [defaultValues, reset]);

  useEffect(() => {
    onPublicSlugChange(publicSlug ?? defaultValues.publicSlug);
  }, [defaultValues.publicSlug, onPublicSlugChange, publicSlug]);

  async function handleFormSubmit(values: PublicProfileFormValues) {
    setIsSaving(true);

    try {
      const updatedProfile = await saveMyProfile(values);
      onProfileSaved(updatedProfile);
      logger.success(m.profile_saved());
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAvatarFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";

    if (!file) {
      return;
    }

    if (!AVATAR_ACCEPTED_TYPES.has(file.type)) {
      setAvatarError(m.profile_photo_invalid_type());
      return;
    }

    if (file.size > AVATAR_MAX_FILE_SIZE) {
      setAvatarError(m.profile_photo_too_large());
      return;
    }

    setIsProcessingAvatar(true);
    setAvatarError(null);

    try {
      const nextAvatarUrl = await createAvatarDataUrl(file);
      setValue("avatarUrl", nextAvatarUrl, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true
      });
    } catch (error) {
      console.error("Failed to prepare avatar image", error);
      setAvatarError(m.profile_photo_upload_failed());
    } finally {
      setIsProcessingAvatar(false);
    }
  }

  function handleAvatarDelete() {
    setAvatarError(null);
    setValue("avatarUrl", null, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true
    });
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="mt-10 space-y-8">
      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-foreground">{m.common_link()}</span>
        <div className="flex h-11 items-center rounded-xl border border-input bg-background-secondary px-4">
          <span className="shrink-0 text-sm text-text-secondary">verseup.co/me/</span>
          <input
            {...register("publicSlug")}
            aria-invalid={Boolean(errors.publicSlug)}
            className="h-full flex-1 bg-transparent pl-2 text-sm text-foreground outline-none"
          />
        </div>
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <UserAvatar
          avatarUrl={avatarUrl}
          name={defaultValues.displayName}
          className="size-24 text-2xl"
        />
        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-sm font-medium text-foreground">{m.profile_photo_title()}</p>
          <p className="text-sm leading-6 text-text-secondary">{m.profile_photo_hint()}</p>
          <div className="flex flex-wrap gap-3">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) => {
                void handleAvatarFileChange(event);
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSaving || isProcessingAvatar}
              onClick={() => avatarInputRef.current?.click()}
            >
              <Icon icon={ImageUploadIcon} size={16} />
              {m.profile_photo_change()}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSaving || isProcessingAvatar || !avatarUrl}
              onClick={handleAvatarDelete}
            >
              <Icon icon={Delete02Icon} size={16} />
              {m.common_remove()}
            </Button>
          </div>
          {avatarError && (
            <p role="alert" className="text-sm leading-6 text-destructive">
              {avatarError}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-5">
        <Input
          {...register("displayName")}
          label={m.common_name()}
          aria-invalid={Boolean(errors.displayName)}
        />

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-foreground">{m.common_bio()}</span>
          <Textarea {...register("bio")} aria-invalid={Boolean(errors.bio)} />
        </label>
      </div>

      <div className="pt-3">
        <h2 className="text-xl font-semibold text-foreground">{m.profile_socials_title()}</h2>
        <div className="mt-5 space-y-4">
          {socialFields.map((field) => (
            <label key={field.key} className="flex items-center gap-2">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center">
                <Icon icon={field.icon} size={24} />
              </div>
              <Input
                {...register(field.key)}
                aria-invalid={Boolean(errors[field.key])}
                placeholder={field.placeholder}
              />
            </label>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-4 pt-4 pb-16">
        <Button type="submit" disabled={isSaving || isProcessingAvatar || !isValid}>
          {isSaving ? m.common_saving() : m.common_save()}
        </Button>
      </div>
    </form>
  );
}
