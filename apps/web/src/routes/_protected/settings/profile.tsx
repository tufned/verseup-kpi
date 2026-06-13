import type { UserDto } from "@verseup/core";
import { ArrowUpRight01Icon, Link04Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ProfileVisibilitySettings,
  PublicProfileSettingsForm,
  TestimonialsSettings,
  fetchMyProfile,
  getPublicPath,
  normalizePublicSlug
} from "~/entities/user";
import { markSetupChecklistAction } from "~/features/setup-checklist";
import { useSessionStore } from "~/features/session/model";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { Badge } from "~/shared/ui/components/badge";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Loader } from "~/shared/ui/components/loader";

export const Route = createFileRoute("/_protected/settings/profile")({
  component: PublicProfileSettingsPage
});

function PublicProfileSettingsPage() {
  const updateUser = useSessionStore((state) => state.updateUser);
  const [profile, setProfile] = useState<UserDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copyLabel, setCopyLabel] = useState(m.profile_copy_link());
  const [isCopySuccessful, setIsCopySuccessful] = useState(false);
  const [currentPublicSlug, setCurrentPublicSlug] = useState("user");

  useEffect(() => {
    let isMounted = true;

    void fetchMyProfile()
      .then((nextProfile) => {
        if (!isMounted) {
          return;
        }

        setProfile(nextProfile);
        setCurrentPublicSlug(nextProfile.publicSlug);
      })
      .catch((error) => {
        console.error("Failed to load profile", error);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const normalizedPublicSlug = useMemo(
    () => normalizePublicSlug(currentPublicSlug),
    [currentPublicSlug]
  );

  const publicPath = useMemo(() => getPublicPath(normalizedPublicSlug), [normalizedPublicSlug]);
  const isPublicProfileHidden = profile ? !profile.isPublicProfileEnabled : false;

  useEffect(() => {
    setCopyLabel(m.profile_copy_link());
    setIsCopySuccessful(false);
  }, [currentPublicSlug]);

  useEffect(() => {
    const defaultCopyLabel = m.profile_copy_link();

    if (copyLabel === defaultCopyLabel && !isCopySuccessful) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setCopyLabel(defaultCopyLabel);
      setIsCopySuccessful(false);
    }, 2000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [copyLabel, isCopySuccessful]);

  function handleProfileSaved(updatedProfile: UserDto) {
    setProfile(updatedProfile);
    setCurrentPublicSlug(updatedProfile.publicSlug);
    updateUser(updatedProfile);
  }

  async function handleCopyLink() {
    if (!profile || typeof window === "undefined") {
      return;
    }

    try {
      const publicUrl = new URL(publicPath, window.location.origin).toString();
      await window.navigator.clipboard.writeText(publicUrl);
      setCopyLabel(m.profile_link_copied());
      setIsCopySuccessful(true);
    } catch (error) {
      console.error("Failed to copy public profile link", error);
      setCopyLabel(m.profile_copy_failed());
      setIsCopySuccessful(false);
    }
  }

  function handleViewPublicProfile() {
    void markSetupChecklistAction("reviewPublicProfile").catch(() => {});
  }

  if (isLoading) {
    return (
      <div>
        <div className="mx-auto max-w-3xl">
          <Loader size="lg" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div>
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-semibold text-foreground">
            {m.page_public_profile_title()}
          </h1>
          <p className="mt-8 text-sm text-destructive">{m.profile_unavailable()}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold text-foreground">
                {m.page_public_profile_title()}
              </h1>
              <Badge
                variant="outline"
                className={
                  isPublicProfileHidden
                    ? "border-yellow-400/50 bg-yellow-400/15 text-yellow-700"
                    : "border-emerald-400/40 bg-emerald-400/10 text-emerald-700"
                }
              >
                {isPublicProfileHidden ? m.profile_status_hidden() : m.profile_status_active()}
              </Badge>
            </div>
            <p className="mt-2 text-sm text-text-secondary">{m.profile_subtitle()}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                void handleCopyLink();
              }}
            >
              <Icon icon={isCopySuccessful ? Tick02Icon : Link04Icon} size={18} />
              {copyLabel}
            </Button>
            <Button asChild>
              <Link
                to={ROUTES.profile.index}
                params={{ publicSlug: normalizedPublicSlug }}
                rel="noreferrer"
                onClick={handleViewPublicProfile}
              >
                <Icon icon={ArrowUpRight01Icon} size={18} />
                {m.profile_view_page()}
              </Link>
            </Button>
          </div>
        </div>

        <PublicProfileSettingsForm
          profile={profile}
          onProfileSaved={handleProfileSaved}
          onPublicSlugChange={setCurrentPublicSlug}
        />

        <TestimonialsSettings />

        <ProfileVisibilitySettings profile={profile} onProfileSaved={handleProfileSaved} />
      </div>
    </div>
  );
}
