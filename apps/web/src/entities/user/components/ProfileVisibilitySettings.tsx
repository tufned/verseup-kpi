import type { UserDto } from "@verseup/core";
import { useEffect, useState } from "react";
import { m } from "~/paraglide/messages";
import logger from "~/shared/lib/utils/logger";
import { Checkbox } from "~/shared/ui/components/checkbox";
import { updateMyProfile } from "../service/user.service";

interface ProfileVisibilitySettingsProps {
  profile: UserDto;
  onProfileSaved: (profile: UserDto) => void;
}

export function ProfileVisibilitySettings({
  profile,
  onProfileSaved
}: ProfileVisibilitySettingsProps) {
  const [isHidden, setIsHidden] = useState(!profile.isPublicProfileEnabled);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setIsHidden(!profile.isPublicProfileEnabled);
  }, [profile.isPublicProfileEnabled]);

  async function handleHiddenChange(nextIsHidden: boolean) {
    setIsHidden(nextIsHidden);
    setIsSaving(true);

    try {
      const updatedProfile = await updateMyProfile({
        isPublicProfileEnabled: !nextIsHidden
      });

      onProfileSaved(updatedProfile);
      logger.success(m.profile_saved());
    } catch (error) {
      setIsHidden(!profile.isPublicProfileEnabled);
      logger.error(error);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="border-t border-border pt-10 pb-16">
      <div className="rounded-3xl border border-border bg-background-secondary p-5 sm:p-6">
        <h2 className="text-xl font-semibold text-foreground">{m.profile_visibility_title()}</h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          {m.profile_visibility_description()}
        </p>

        <Checkbox
          checked={isHidden}
          disabled={isSaving}
          className="mt-5 bg-background hover:bg-background data-[state=checked]:border-yellow-400/50 data-[state=checked]:bg-yellow-400/10"
          controlClassName="group-data-[state=checked]/checkbox:border-yellow-500 group-data-[state=checked]/checkbox:bg-yellow-500"
          label={m.profile_hide_toggle()}
          text={m.profile_hide_toggle_hint()}
          onCheckedChange={(checked) => {
            void handleHiddenChange(checked === true);
          }}
        />
      </div>
    </section>
  );
}
