import { createFileRoute, getRouteApi, useLocation } from "@tanstack/react-router";
import { LANGUAGE } from "@verseup/core";
import { useEffect, useState } from "react";
import {
  unlinkPublicClientGoogleIdentity,
  updatePublicClientByToken,
  usePublicClientStore
} from "~/entities/client";
import { m } from "~/paraglide/messages";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";
import { applyEntityLocale, languageToLocale } from "~/shared/lib/i18n/entity-locale";
import { buildApiUrl } from "~/shared/lib/http-client";
import { resolveTimeZone } from "~/shared/lib/time-zone";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { TimeZoneSelect } from "~/shared/ui/components/time-zone-select";

export const Route = createFileRoute("/c/$clientToken/settings")({
  component: ClientPublicSettingsPage
});

const clientPublicRouteApi = getRouteApi("/c/$clientToken");

function ClientPublicSettingsPage() {
  const loaderData = clientPublicRouteApi.useLoaderData();
  const storeClient = usePublicClientStore((state) => state.client);
  const setPublicClient = usePublicClientStore((state) => state.setClient);
  const client =
    storeClient?.publicToken === loaderData?.access?.client?.publicToken ? storeClient : null;
  const [language, setLanguage] = useState<LANGUAGE>(client?.language ?? LANGUAGE.EN);
  const [isSavingLanguage, setIsSavingLanguage] = useState(false);
  const [timeZone, setTimeZone] = useState(resolveTimeZone(client?.timeZone));
  const [isSavingTimeZone, setIsSavingTimeZone] = useState(false);
  const [isUnlinkingGoogle, setIsUnlinkingGoogle] = useState(false);
  const [isUnlinkConfirmOpen, setIsUnlinkConfirmOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (!client) {
      return;
    }

    setLanguage(client.language);
    setTimeZone(resolveTimeZone(client.timeZone));
  }, [client]);

  if (!client) {
    return null;
  }

  const publicClient = client;
  const locale = languageToLocale(publicClient.language);
  const googleLinkUrl = buildApiUrl(
    API_ROUTES.auth.clientGoogle(publicClient.publicToken, locale, location.pathname)
  );
  const googleIdentity = publicClient.googleIdentity;
  const googleIdentityName = googleIdentity?.displayName ?? googleIdentity?.email ?? "";

  async function handleLanguageChange(nextLanguage: LANGUAGE) {
    if (nextLanguage === language || isSavingLanguage) {
      return;
    }

    const previousLanguage = language;
    setLanguage(nextLanguage);
    setIsSavingLanguage(true);

    try {
      const updatedClient = await updatePublicClientByToken(publicClient.publicToken, {
        language: nextLanguage
      });

      setPublicClient(updatedClient);
      applyEntityLocale(updatedClient.language);
      logger.success(m.client_page_settings_saved());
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
      const updatedClient = await updatePublicClientByToken(publicClient.publicToken, {
        timeZone: nextTimeZone
      });

      setPublicClient(updatedClient);
      setTimeZone(resolveTimeZone(updatedClient.timeZone));
      logger.success(m.client_page_settings_saved());
    } catch (error) {
      setTimeZone(previousTimeZone);
      logger.error(error);
    } finally {
      setIsSavingTimeZone(false);
    }
  }

  async function handleUnlinkGoogle(): Promise<boolean> {
    setIsUnlinkingGoogle(true);

    try {
      const updatedClient = await unlinkPublicClientGoogleIdentity(publicClient.publicToken);

      setPublicClient(updatedClient);
      logger.success(m.client_page_google_unlinked());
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
      <section className="mt-8 pb-24 sm:pb-8">
        <div className="mt-6">
          <h1 className="text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
            {m.client_page_settings_title()}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-text-secondary">
            {m.client_page_settings_description()}
          </p>
        </div>

        <div className="mt-6 space-y-5">
          <section className="space-y-4 rounded-2xl border border-input px-4 py-5 sm:px-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {m.client_page_settings_google_account_label()}
              </h2>
              <p className="mt-1 text-sm leading-6 text-text-secondary">
                {publicClient.isGoogleLinked
                  ? m.client_page_settings_google_linked_description()
                  : m.client_page_settings_google_unlinked_description()}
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

            {publicClient.isGoogleLinked ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsUnlinkConfirmOpen(true)}
                disabled={isSavingLanguage || isUnlinkingGoogle}
              >
                {isUnlinkingGoogle
                  ? m.client_page_settings_google_unlinking()
                  : m.client_page_settings_google_unlink()}
              </Button>
            ) : (
              <Button asChild>
                <a href={googleLinkUrl}>
                  <img src="/icons/google.svg" alt="" className="size-5" />
                  {m.client_page_settings_google_link()}
                </a>
              </Button>
            )}
          </section>

          <section className="space-y-3 rounded-2xl border border-input px-4 py-5 sm:px-5">
            <label
              htmlFor="public-client-settings-language"
              className="text-sm font-semibold text-foreground"
            >
              {m.client_page_settings_language_label()}
            </label>
            <Select
              value={language}
              onValueChange={(nextLanguage) => {
                void handleLanguageChange(nextLanguage as LANGUAGE);
              }}
              disabled={isSavingLanguage}
            >
              <SelectTrigger id="public-client-settings-language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={LANGUAGE.EN}>{m.client_page_settings_language_en()}</SelectItem>
                <SelectItem value={LANGUAGE.UK}>{m.client_page_settings_language_uk()}</SelectItem>
              </SelectContent>
            </Select>
          </section>

          <section className="space-y-3 rounded-2xl border border-input px-4 py-5 sm:px-5">
            <label
              htmlFor="public-client-settings-time-zone"
              className="text-sm font-semibold text-foreground"
            >
              {m.settings_time_zone_title()}
            </label>
            <TimeZoneSelect
              id="public-client-settings-time-zone"
              value={timeZone}
              onValueChange={(nextTimeZone) => {
                void handleTimeZoneChange(nextTimeZone);
              }}
              disabled={isSavingTimeZone}
            />
          </section>
        </div>
      </section>

      <ConfirmDialog
        open={isUnlinkConfirmOpen}
        title={m.client_page_settings_google_unlink_confirm_title()}
        description={m.client_page_settings_google_unlink_confirm_description()}
        confirmLabel={m.client_page_settings_google_unlink()}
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
