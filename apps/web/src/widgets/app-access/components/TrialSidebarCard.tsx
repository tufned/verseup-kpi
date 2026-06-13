import { Link } from "@tanstack/react-router";
import { TimeQuarterPassIcon } from "@hugeicons/core-free-icons";
import { UserAppAccessStatus, getUserAppAccessState, type AuthMeDto } from "@verseup/core";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { Icon } from "~/shared/ui/components/icon";

interface TrialSidebarCardProps {
  user: AuthMeDto["user"] | null;
}

export function TrialSidebarCard({ user }: TrialSidebarCardProps) {
  if (!user || user.appAccess?.status === UserAppAccessStatus.Active) {
    return null;
  }

  const access = getUserAppAccessState(user);

  if (!access.hasAccess) {
    return null;
  }

  const label =
    user.appAccess?.status === UserAppAccessStatus.PendingManualReview
      ? m.app_access_sidebar_pending()
      : m.app_access_trial_days_left({ count: access.trialDaysLeft });

  return (
    <Link
      to={ROUTES.upgrade}
      className="mb-3 flex items-center gap-3 rounded-2xl bg-accent-secondary-color/9 px-2 py-3 text-left transition-colors hover:bg-accent-secondary-color/12 corner-superellipse/1.25"
    >
      <Icon icon={TimeQuarterPassIcon} size={20} className="text-accent-secondary-color ml-1" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-accent-secondary-color">{label}</p>
        <p className="truncate text-xs text-text-secondary">{m.app_access_sidebar_upgrade()}</p>
      </div>
    </Link>
  );
}
