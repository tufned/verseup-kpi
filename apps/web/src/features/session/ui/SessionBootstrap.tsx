import type { AuthMeDto } from "@verseup/core";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import ROUTES from "~/shared/config/app/routes.config";
import { useSyncedEntityLocale } from "~/shared/lib/i18n/entity-locale";
import { localizeHref } from "~/shared/lib/utils/localize-href";
import { useSessionStore } from "../model";

interface SessionBootstrapProps {
  authMe: AuthMeDto;
  children: ReactNode;
}

export function SessionBootstrap({ authMe, children }: SessionBootstrapProps) {
  const navigate = useNavigate();
  const hydrateFromSsr = useSessionStore((state) => state.hydrateFromSsr);
  const bootstrap = useSessionStore((state) => state.bootstrap);
  useSyncedEntityLocale(authMe.user.language);

  useEffect(() => {
    let isMounted = true;

    hydrateFromSsr(authMe);

    void bootstrap()
      .then((isAuthenticated) => {
        if (!isAuthenticated && isMounted) {
          void navigate({ href: localizeHref(ROUTES.login), replace: true });
        }
      })
      .catch((error) => {
        console.error("Failed to bootstrap the session", error);
      });

    return () => {
      isMounted = false;
    };
  }, [authMe, bootstrap, hydrateFromSsr, navigate]);

  return children;
}
