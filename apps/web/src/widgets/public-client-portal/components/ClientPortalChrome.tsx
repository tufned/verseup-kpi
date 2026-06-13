import {
  CoinsDollarIcon,
  Settings01Icon,
  TranslateIcon,
  UserIcon
} from "@hugeicons/core-free-icons";
import { Link, useLocation } from "@tanstack/react-router";
import type { PublicClientDto } from "@verseup/core";
import { useMemo } from "react";
import { UserAvatar } from "~/entities/user";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { cn } from "~/shared/lib/utils/cn";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Logo } from "~/shared/ui/components/logo";

interface ClientPublicHeaderProps {
  client: PublicClientDto;
}

export function ClientPublicHeader({ client }: ClientPublicHeaderProps) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
        {m.client_page_hello({ name: client.name })}
      </h1>

      <Link
        to={ROUTES.profile.index}
        params={{ publicSlug: client.tutor.publicSlug }}
        search={{ clientToken: client.publicToken }}
      >
        <div className="flex items-center gap-3 hover:bg-background-secondary-hover transition-colors rounded-2xl corner-superellipse/1.125 p-2 -ml-2">
          <div className="shrink-0">
            <UserAvatar
              avatarUrl={client.tutor.avatarUrl}
              name={client.tutor.displayName}
              className="size-10 rounded-full"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs tracking-wide text-text-secondary">
              {m.client_page_your_tutor()}
            </p>
            <div className="mt-0.5 block truncate leading-tight font-semibold text-foreground transition-colors hover:text-foreground/80">
              {client.tutor.displayName}
            </div>
          </div>
        </div>
      </Link>
    </section>
  );
}

interface PublicClientFloatingNavProps {
  clientToken: string;
}

export function PublicClientFloatingNav({ clientToken }: PublicClientFloatingNavProps) {
  const location = useLocation();
  const isBalanceHistoryPage = location.pathname.endsWith("/balance-history");
  const isAppointmentPage = location.pathname.includes("/appointments/");
  const isSettingsPage = location.pathname.endsWith("/settings");
  const isVocabularyPage = location.pathname.endsWith("/vocabulary");

  const items = useMemo(
    () => [
      {
        to: ROUTES.clientPage,
        label: m.client_page_offerings_title(),
        icon: UserIcon,
        active: !isBalanceHistoryPage && !isAppointmentPage && !isSettingsPage && !isVocabularyPage
      },
      {
        to: ROUTES.clientVocabulary,
        label: m.vocabulary_student_title(),
        icon: TranslateIcon,
        active: isVocabularyPage
      },
      {
        to: ROUTES.clientBalanceHistory,
        label: m.student_tab_balance_history(),
        icon: CoinsDollarIcon,
        active: isBalanceHistoryPage
      },
      {
        to: ROUTES.clientSettings,
        label: m.client_page_settings(),
        icon: Settings01Icon,
        active: isSettingsPage
      }
    ],
    [isAppointmentPage, isBalanceHistoryPage, isSettingsPage, isVocabularyPage]
  );

  return (
    <nav
      aria-label={m.client_page_offerings_title()}
      className="sticky w-fit left-1/2 -translate-x-1/2 bottom-8 z-30 flex items-center rounded-full corner-superellipse/1.125 bg-popup-background shadow-xs px-2 py-1 backdrop-blur-md"
    >
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          params={{ clientToken }}
          aria-label={item.label}
          aria-current={item.active ? "page" : undefined}
          title={item.label}
          className={cn(
            "flex items-center justify-center rounded-full text-white size-12 hover:opacity-90 transition-all",
            !item.active && "opacity-50"
          )}
        >
          <Icon icon={item.icon} size={24} />
        </Link>
      ))}
    </nav>
  );
}

export function ClientPageNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
      <Logo icon ariaHidden className="h-10 opacity-20" />
      <h1 className="mt-6 text-2xl font-semibold text-foreground">
        {m.client_page_not_found_title()}
      </h1>
      <p className="mt-3 text-sm leading-6 text-text-secondary">
        {m.client_page_not_found_description()}
      </p>
      <Button asChild variant="outline" className="mt-6">
        <Link to={ROUTES.landing}>{m.common_go_home()}</Link>
      </Button>
    </div>
  );
}
