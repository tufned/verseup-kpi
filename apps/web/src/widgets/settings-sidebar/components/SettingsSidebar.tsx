import { Link, getRouteApi, useLocation } from "@tanstack/react-router";
import { UserAppAccessStatus } from "@verseup/core";
import {
  Archive02Icon,
  CustomizeIcon,
  Invoice02Icon,
  StoreManagement01Icon,
  UserEdit01Icon
} from "@hugeicons/core-free-icons";
import { Icon } from "~/shared/ui/components/icon";
import ROUTES from "~/shared/config/app/routes.config";
import { m } from "~/paraglide/messages";
import { selectSessionUser, useSessionStore } from "~/features/session/model";
import { cn } from "~/shared/lib/utils/cn";

const SETTINGS_ROUTES = ROUTES.settings;
const protectedRouteApi = getRouteApi("/_protected");

function getNavItems({ showSubscription }: { showSubscription: boolean }) {
  const items = [
    { to: SETTINGS_ROUTES.general, label: m.settings_nav_general(), icon: CustomizeIcon },
    {
      to: SETTINGS_ROUTES.profile,
      label: m.settings_nav_public_profile(),
      icon: UserEdit01Icon
    },
    {
      to: SETTINGS_ROUTES.subscription,
      label: m.settings_nav_subscription(),
      icon: Invoice02Icon
    },
    {
      to: SETTINGS_ROUTES.services,
      label: m.settings_nav_lesson_types(),
      icon: StoreManagement01Icon
    },
    {
      to: SETTINGS_ROUTES.archivedClients,
      label: m.settings_nav_archived_clients(),
      icon: Archive02Icon
    }
  ];

  return showSubscription
    ? items
    : items.filter((item) => item.to !== SETTINGS_ROUTES.subscription);
}

export default function SettingsTabs() {
  const { authMe } = protectedRouteApi.useRouteContext();
  const sessionUser = useSessionStore(selectSessionUser);
  const user = sessionUser ?? authMe.user;
  const location = useLocation();
  const navItems = getNavItems({
    showSubscription: user.appAccess?.status !== UserAppAccessStatus.Trialing
  });
  const activeItem =
    navItems.find(
      (item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
    ) ?? navItems.find((item) => item.to === SETTINGS_ROUTES.general);

  return (
    <div className="w-full lg:w-[200px] lg:shrink-0">
      <h1 className="text-2xl font-semibold text-foreground">{m.settings_heading()}</h1>

      <nav aria-label={m.settings_heading()} className="mt-5 flex flex-col gap-1">
        {navItems.map((item) => {
          const isActive = activeItem?.to === item.to;

          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex min-h-10 w-full items-center gap-3 rounded-2xl px-3 py-2 text-sm font-semibold text-text-secondary transition-colors corner-superellipse/1.25 hover:bg-background-secondary hover:text-foreground",
                isActive && "bg-background-secondary text-foreground"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon icon={item.icon} size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
