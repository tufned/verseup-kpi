import { Outlet, createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import type { PublicClientAccessDto } from "@verseup/core";
import { useEffect, useRef, useState } from "react";
import {
  fetchPublicClient,
  fetchPublicClientAccess,
  getPublicClientTimeZones,
  usePublicClientStore
} from "~/entities/client";
import { useSessionStore } from "~/features/session/model";
import { AppointmentDetailDrawerHost } from "~/widgets/appointment-details";
import { m } from "~/paraglide/messages";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";
import { SEO, SITE_URL } from "~/shared/config/constants/seo";
import {
  languageToLocale,
  setServerLocaleFromLanguage,
  useSyncedEntityLocale
} from "~/shared/lib/i18n/entity-locale";
import { buildApiUrl } from "~/shared/lib/http-client";
import { validateClientPageSearch } from "~/shared/lib/router/client-page-search";
import { cn } from "~/shared/lib/utils/cn";
import logger from "~/shared/lib/utils/logger";
import { PublicFooter } from "~/widgets/public-footer";
import {
  ClientAccessChecking,
  ClientAccessGate,
  ClientGoogleLinkPrompt,
  ClientGoogleReminderBar,
  ClientPageNotFound,
  PublicClientFloatingNav
} from "~/widgets/public-client-portal";

interface ClientPublicLoaderData {
  access: PublicClientAccessDto | null;
}

const EMPTY_CLIENT_PUBLIC_LOADER_DATA: ClientPublicLoaderData = {
  access: null
};

export const Route = createFileRoute("/c/$clientToken")({
  validateSearch: validateClientPageSearch,
  loader: async ({ params }): Promise<ClientPublicLoaderData> => {
    try {
      const access = await fetchPublicClientAccess(params.clientToken);
      setServerLocaleFromLanguage(access.client?.language);

      return { access };
    } catch {
      return { access: null };
    }
  },
  head: ({ loaderData, params }) => {
    const pageUrl = `${SITE_URL}/c/${encodeURIComponent(params.clientToken)}`;
    const accessClient = loaderData?.access?.client;

    if (!accessClient) {
      return {
        meta: [
          { title: "Client page" },
          { name: "description", content: SEO.description },
          { property: "og:url", content: pageUrl },
          { name: "robots", content: "noindex,nofollow" }
        ]
      };
    }

    const title = `${accessClient.name} — ${accessClient.tutor.displayName}`;

    return {
      meta: [
        { title },
        { name: "description", content: SEO.description },
        { property: "og:title", content: title },
        { property: "og:url", content: pageUrl },
        { name: "robots", content: "noindex,nofollow" }
      ]
    };
  },
  component: ClientPublicLayout
});

function ClientPublicLayout() {
  const loaderData = Route.useLoaderData() ?? EMPTY_CLIENT_PUBLIC_LOADER_DATA;
  const { clientToken } = Route.useParams();
  const search = Route.useSearch() ?? {};
  const location = useLocation();
  const navigate = useNavigate({ from: Route.fullPath });
  const bootstrapSession = useSessionStore((state) => state.bootstrap);
  const storeClient = usePublicClientStore((state) => state.client);
  const setPublicClient = usePublicClientStore((state) => state.setClient);
  const clearPublicClient = usePublicClientStore((state) => state.clearClient);
  const [access, setAccess] = useState(loaderData.access);
  const accessClientToken = access?.client?.publicToken ?? null;
  const client = storeClient?.publicToken === accessClientToken ? storeClient : null;
  const [isCheckingAccess, setIsCheckingAccess] = useState(Boolean(loaderData.access?.exists));
  const [isGoogleLinkPromptOpen, setIsGoogleLinkPromptOpen] = useState(false);
  const [isGoogleLinkPromptDismissed, setIsGoogleLinkPromptDismissed] = useState(false);
  const handledClientGoogleStatusRef = useRef<string | undefined>(undefined);
  const promptedClientTokenRef = useRef<string | null>(null);
  const isAppointmentPage = location.pathname.includes("/appointments/");
  const isGoogleUnlinked = Boolean(client && !client.isGoogleLinked);
  const entityLanguage = client?.language ?? access?.client?.language;
  const locale = languageToLocale(entityLanguage);
  const clientGoogleLinkUrl = client
    ? buildApiUrl(API_ROUTES.auth.clientGoogle(client.publicToken, locale, location.pathname))
    : "";
  useSyncedEntityLocale(entityLanguage);

  useEffect(() => {
    return () => {
      clearPublicClient();
    };
  }, [clearPublicClient]);

  useEffect(() => {
    let isCancelled = false;

    setAccess(loaderData.access);

    if (!loaderData.access?.exists) {
      clearPublicClient();
      setIsCheckingAccess(false);
      return;
    }

    setIsCheckingAccess(true);

    async function loadPublicClient() {
      await bootstrapSession().catch(() => false);

      const nextAccess = await fetchPublicClientAccess(clientToken).catch(() => loaderData.access);

      if (isCancelled) {
        return;
      }

      setAccess(nextAccess);

      if (!nextAccess?.isAccessGranted) {
        clearPublicClient();
        setIsCheckingAccess(false);
        return;
      }

      try {
        const nextClient = await fetchPublicClient(clientToken);

        if (!isCancelled) {
          setPublicClient(nextClient);
        }
      } catch {
        if (!isCancelled) {
          clearPublicClient();
        }
      } finally {
        if (!isCancelled) {
          setIsCheckingAccess(false);
        }
      }
    }

    void loadPublicClient();

    return () => {
      isCancelled = true;
    };
  }, [bootstrapSession, clearPublicClient, clientToken, loaderData.access, setPublicClient]);

  useEffect(() => {
    const clientGoogleStatus = search.clientGoogle;

    if (!clientGoogleStatus || handledClientGoogleStatusRef.current === clientGoogleStatus) {
      return;
    }

    handledClientGoogleStatusRef.current = clientGoogleStatus;

    if (clientGoogleStatus === "linked") {
      logger.success(m.client_page_google_linked());
    } else if (clientGoogleStatus === "unlinked") {
      logger.success(m.client_page_google_unlinked());
    } else if (clientGoogleStatus === "wrong_account") {
      logger.error(m.client_page_google_wrong_account());
    } else if (clientGoogleStatus === "failed") {
      logger.error(m.client_page_google_failed());
    }

    void navigate({
      search: (previous) => ({
        ...(previous?.payment ? { payment: previous.payment } : {})
      }),
      replace: true
    });
  }, [navigate, search.clientGoogle]);

  useEffect(() => {
    if (!client) {
      setIsGoogleLinkPromptOpen(false);
      return;
    }

    if (promptedClientTokenRef.current !== client.publicToken) {
      promptedClientTokenRef.current = client.publicToken;
      setIsGoogleLinkPromptDismissed(false);
    }

    if (client.isGoogleLinked) {
      setIsGoogleLinkPromptOpen(false);
      setIsGoogleLinkPromptDismissed(false);
      return;
    }

    if (!isGoogleLinkPromptDismissed) {
      setIsGoogleLinkPromptOpen(true);
    }
  }, [client, isGoogleLinkPromptDismissed]);

  return (
    <div
      className={cn(
        "flex min-h-screen flex-col bg-background px-6 pb-4 sm:pb-4 sm:px-10",
        isGoogleUnlinked ? "pt-16" : "pt-8"
      )}
    >
      {isGoogleUnlinked ? <ClientGoogleReminderBar googleLinkUrl={clientGoogleLinkUrl} /> : null}
      <main className="flex-1">
        {!access?.exists ? (
          <ClientPageNotFound />
        ) : !client && isCheckingAccess ? (
          <ClientAccessChecking />
        ) : !client ? (
          <ClientAccessGate
            access={access}
            clientToken={clientToken}
            onAccessGranted={setPublicClient}
          />
        ) : (
          <div
            className={cn(
              "mx-auto w-full relative pt-2 pb-4",
              isAppointmentPage ? "max-w-6xl" : "max-w-3xl"
            )}
          >
            <Outlet />

            <ClientGoogleLinkPrompt
              googleLinkUrl={clientGoogleLinkUrl}
              isOpen={isGoogleLinkPromptOpen}
              onOpenChange={(isOpen) => {
                setIsGoogleLinkPromptOpen(isOpen);

                if (!isOpen) {
                  setIsGoogleLinkPromptDismissed(true);
                }
              }}
            />
          </div>
        )}
      </main>

      {client && !isAppointmentPage ? <PublicClientFloatingNav clientToken={clientToken} /> : null}

      <PublicFooter />

      {client ? <PublicClientAppointmentDrawerHost client={client} /> : null}
    </div>
  );
}

function PublicClientAppointmentDrawerHost({
  client
}: {
  client: NonNullable<ReturnType<typeof usePublicClientStore.getState>["client"]>;
}) {
  const { displayTimeZone, tutorTimeZone } = getPublicClientTimeZones(client);

  return (
    <AppointmentDetailDrawerHost
      options={{
        mode: "publicClient",
        publicClient: {
          clientToken: client.publicToken,
          cancellationPolicyHours: client.tutor.cancellationPolicyHours,
          timeZone: displayTimeZone,
          tutorTimeZone
        }
      }}
    />
  );
}
