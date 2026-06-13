import { createFileRoute, getRouteApi, useLocation } from "@tanstack/react-router";
import { LANGUAGE, type WorkingHourDto } from "@verseup/core";
import { Delete02Icon, ImageUploadIcon } from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  unlinkPublicStaffGoogleIdentity,
  updatePublicStaffByToken,
  usePublicStaffStore
} from "~/entities/staff";
import { UserAvatar, WorkingHoursEditor } from "~/entities/user";
import {
  AVATAR_ACCEPTED_TYPES,
  AVATAR_MAX_FILE_SIZE,
  createAvatarDataUrl
} from "~/entities/user/lib/avatar-image";
import { m } from "~/paraglide/messages";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";
import { applyEntityLocale, languageToLocale } from "~/shared/lib/i18n/entity-locale";
import { buildApiUrl } from "~/shared/lib/http-client";
import { resolveTimeZone } from "~/shared/lib/time-zone";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import { Icon } from "~/shared/ui/components/icon";
import { Input } from "~/shared/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { TimeZoneSelect } from "~/shared/ui/components/time-zone-select";

const staffRouteApi = getRouteApi("/s/$staffToken");

export const Route = createFileRoute("/s/$staffToken/settings")({
  component: StaffPublicSettingsPage
});

function StaffPublicSettingsPage() {
  const loaderData = staffRouteApi.useLoaderData();
  const storeStaff = usePublicStaffStore((state) => state.staff);
  const setPublicStaff = usePublicStaffStore((state) => state.setStaff);
  const staff =
    storeStaff?.publicToken === loaderData?.access?.staff?.publicToken ? storeStaff : null;
  const location = useLocation();

  const [name, setName] = useState(staff?.name ?? "");
  const [avatar, setAvatar] = useState<string | null>(staff?.avatar ?? null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isProcessingAvatar, setIsProcessingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [language, setLanguage] = useState<LANGUAGE>(staff?.language ?? LANGUAGE.EN);
  const [isSavingLanguage, setIsSavingLanguage] = useState(false);
  const [timeZone, setTimeZone] = useState(resolveTimeZone(staff?.timeZone));
  const [isSavingTimeZone, setIsSavingTimeZone] = useState(false);
  const [workingHours, setWorkingHours] = useState<WorkingHourDto[]>(staff?.workingHours ?? []);
  const [isSavingWorkingHours, setIsSavingWorkingHours] = useState(false);
  const [isUnlinkingGoogle, setIsUnlinkingGoogle] = useState(false);
  const [isUnlinkConfirmOpen, setIsUnlinkConfirmOpen] = useState(false);

  useEffect(() => {
    if (!staff) {
      return;
    }

    setName(staff.name);
    setAvatar(staff.avatar);
    setAvatarError(null);
    setLanguage(staff.language);
    setTimeZone(resolveTimeZone(staff.timeZone));
    setWorkingHours(staff.workingHours);
  }, [staff]);

  if (!staff) {
    return null;
  }

  const publicStaff = staff;
  const locale = languageToLocale(publicStaff.language);
  const googleLinkUrl = buildApiUrl(
    API_ROUTES.auth.staffGoogle(publicStaff.publicToken, locale, location.pathname)
  );
  const googleIdentity = publicStaff.googleIdentity;
  const googleIdentityName = googleIdentity?.displayName ?? googleIdentity?.email ?? "";
  const isProfileDirty = name.trim() !== publicStaff.name || avatar !== publicStaff.avatar;

  async function handleSaveProfile() {
    if (!name.trim() || isSavingProfile || isProcessingAvatar) {
      return;
    }

    setIsSavingProfile(true);

    try {
      const updatedStaff = await updatePublicStaffByToken(publicStaff.publicToken, {
        name: name.trim(),
        avatar
      });

      setPublicStaff(updatedStaff);
      logger.success(m.staff_portal_settings_saved());
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSavingProfile(false);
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
      setAvatar(await createAvatarDataUrl(file));
    } catch (error) {
      console.error("Failed to prepare staff avatar image", error);
      setAvatarError(m.profile_photo_upload_failed());
    } finally {
      setIsProcessingAvatar(false);
    }
  }

  function handleAvatarDelete() {
    setAvatarError(null);
    setAvatar(null);
  }

  async function handleLanguageChange(nextLanguage: LANGUAGE) {
    if (nextLanguage === language || isSavingLanguage) {
      return;
    }

    const previousLanguage = language;
    setLanguage(nextLanguage);
    setIsSavingLanguage(true);

    try {
      const updatedStaff = await updatePublicStaffByToken(publicStaff.publicToken, {
        language: nextLanguage
      });

      setPublicStaff(updatedStaff);
      applyEntityLocale(updatedStaff.language);
      logger.success(m.staff_portal_settings_saved());
    } catch (error) {
      setLanguage(previousLanguage);
      logger.error(error);
    } finally {
      setIsSavingLanguage(false);
    }
  }

  async function handleTimeZoneChange(nextTimeZone: string) {
    if (nextTimeZone === timeZone || isSavingTimeZone) {
      return;
    }

    const previousTimeZone = timeZone;
    setTimeZone(nextTimeZone);
    setIsSavingTimeZone(true);

    try {
      const updatedStaff = await updatePublicStaffByToken(publicStaff.publicToken, {
        timeZone: nextTimeZone
      });

      setPublicStaff(updatedStaff);
      setTimeZone(resolveTimeZone(updatedStaff.timeZone));
      logger.success(m.staff_portal_settings_saved());
    } catch (error) {
      setTimeZone(previousTimeZone);
      logger.error(error);
    } finally {
      setIsSavingTimeZone(false);
    }
  }

  async function handleSaveWorkingHours() {
    if (isSavingWorkingHours) {
      return;
    }

    setIsSavingWorkingHours(true);

    try {
      const updatedStaff = await updatePublicStaffByToken(publicStaff.publicToken, {
        workingHours
      });

      setPublicStaff(updatedStaff);
      setWorkingHours(updatedStaff.workingHours);
      logger.success(m.staff_portal_settings_saved());
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSavingWorkingHours(false);
    }
  }

  async function handleUnlinkGoogle(): Promise<boolean> {
    setIsUnlinkingGoogle(true);

    try {
      const updatedStaff = await unlinkPublicStaffGoogleIdentity(publicStaff.publicToken);

      setPublicStaff(updatedStaff);
      logger.success(m.staff_portal_google_unlinked());
      return true;
    } catch (error) {
      logger.error(error);
      return false;
    } finally {
      setIsUnlinkingGoogle(false);
    }
  }

  return (
    <>
      <section className="mt-8 pb-24 sm:pb-8 px-4 sm:px-6 lg:pb-6">
        <div className="mt-6">
          <h1 className="text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
            {m.staff_portal_settings_title()}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-text-secondary">
            {m.staff_portal_settings_description()}
          </p>
        </div>

        <div className="mt-6 space-y-5">
          <section className="space-y-4 rounded-2xl border border-input px-4 py-5 sm:px-5">
            <h2 className="text-sm font-semibold text-foreground">
              {m.staff_portal_settings_profile_title()}
            </h2>

            <div className="flex flex-wrap items-center gap-4">
              <UserAvatar
                avatarUrl={avatar}
                name={name || publicStaff.name}
                className="size-16 rounded-full"
              />
              <div className="min-w-0 flex-1 space-y-3">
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
                    disabled={isSavingProfile || isProcessingAvatar || !avatar}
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

            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              label={m.staff_portal_settings_name_label()}
              disabled={isSavingProfile}
            />

            <Button
              type="button"
              onClick={handleSaveProfile}
              disabled={!isProfileDirty || isSavingProfile || isProcessingAvatar || !name.trim()}
            >
              {isSavingProfile ? m.common_saving() : m.common_save()}
            </Button>
          </section>

          <section className="space-y-4 rounded-2xl border border-input px-4 py-5 sm:px-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {m.staff_portal_settings_google_account_label()}
              </h2>
              <p className="mt-1 text-sm leading-6 text-text-secondary">
                {publicStaff.isGoogleLinked
                  ? m.staff_portal_settings_google_linked_description()
                  : m.staff_portal_settings_google_unlinked_description()}
              </p>
            </div>

            {googleIdentity && (
              <div className="rounded-xl bg-background px-4 py-3">
                <p className="truncate text-sm font-semibold text-foreground">
                  {googleIdentityName}
                </p>
                <p className="mt-1 truncate text-sm text-text-secondary">{googleIdentity.email}</p>
              </div>
            )}

            {publicStaff.isGoogleLinked ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsUnlinkConfirmOpen(true)}
                disabled={isUnlinkingGoogle}
              >
                {isUnlinkingGoogle
                  ? m.staff_portal_settings_google_unlinking()
                  : m.staff_portal_settings_google_unlink()}
              </Button>
            ) : (
              <Button asChild>
                <a href={googleLinkUrl}>
                  <img src="/icons/google.svg" alt="" className="size-5" />
                  {m.staff_portal_settings_google_link()}
                </a>
              </Button>
            )}
          </section>

          <section className="space-y-3 rounded-2xl border border-input px-4 py-5 sm:px-5">
            <label
              htmlFor="public-staff-settings-language"
              className="text-sm font-semibold text-foreground"
            >
              {m.staff_portal_settings_language_label()}
            </label>
            <Select
              value={language}
              onValueChange={(nextLanguage) => {
                void handleLanguageChange(nextLanguage as LANGUAGE);
              }}
              disabled={isSavingLanguage}
            >
              <SelectTrigger id="public-staff-settings-language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={LANGUAGE.EN}>{m.staff_portal_settings_language_en()}</SelectItem>
                <SelectItem value={LANGUAGE.UK}>{m.staff_portal_settings_language_uk()}</SelectItem>
              </SelectContent>
            </Select>
          </section>

          <section className="space-y-3 rounded-2xl border border-input px-4 py-5 sm:px-5">
            <label
              htmlFor="public-staff-settings-time-zone"
              className="text-sm font-semibold text-foreground"
            >
              {m.staff_portal_settings_time_zone_label()}
            </label>
            <TimeZoneSelect
              id="public-staff-settings-time-zone"
              value={timeZone}
              onValueChange={(nextTimeZone) => {
                void handleTimeZoneChange(nextTimeZone);
              }}
              disabled={isSavingTimeZone}
            />
          </section>

          <section className="space-y-4 rounded-2xl border border-input px-4 py-5 sm:px-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {m.staff_portal_settings_working_hours_label()}
              </h2>
              <p className="mt-1 text-sm leading-6 text-text-secondary">
                {m.staff_portal_settings_working_hours_description()}
              </p>
            </div>

            <WorkingHoursEditor value={workingHours} onChange={setWorkingHours} />

            <Button type="button" onClick={handleSaveWorkingHours} disabled={isSavingWorkingHours}>
              {m.common_save()}
            </Button>
          </section>
        </div>
      </section>

      <ConfirmDialog
        open={isUnlinkConfirmOpen}
        title={m.staff_portal_settings_google_unlink_confirm_title()}
        description={m.staff_portal_settings_google_unlink_confirm_description()}
        confirmLabel={m.staff_portal_settings_google_unlink()}
        variant="destructive"
        isLoading={isUnlinkingGoogle}
        onOpenChange={(open) => {
          if (isUnlinkingGoogle) {
            return;
          }

          setIsUnlinkConfirmOpen(open);
        }}
        onConfirm={async () => {
          const unlinked = await handleUnlinkGoogle();

          if (unlinked) {
            setIsUnlinkConfirmOpen(false);
          }
        }}
      />
    </>
  );
}
