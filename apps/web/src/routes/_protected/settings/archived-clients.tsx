import { createFileRoute } from "@tanstack/react-router";
import { ArchiveRestoreIcon } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useState } from "react";
import type { ClientDto } from "@verseup/core";
import {
  ClientAvatar,
  fetchArchivedClients,
  restoreClient,
  useClientsStore
} from "~/entities/client";
import { m } from "~/paraglide/messages";
import { formatShortDateTime } from "~/shared/lib/utils/format-short-date-time";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import { ConfirmDialog } from "~/shared/ui/components/confirm-dialog";
import { Icon } from "~/shared/ui/components/icon";
import { Loader } from "~/shared/ui/components/loader";

export const Route = createFileRoute("/_protected/settings/archived-clients")({
  component: ArchivedClientsSettingsPage
});

function ArchivedClientsSettingsPage() {
  const loadClients = useClientsStore((state) => state.loadClients);
  const loadGroups = useClientsStore((state) => state.loadGroups);
  const [clients, setClients] = useState<ClientDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [restoreTarget, setRestoreTarget] = useState<ClientDto | null>(null);
  const [restoringClientId, setRestoringClientId] = useState<number | null>(null);

  const loadArchivedClients = useCallback(async () => {
    setIsLoading(true);

    try {
      setClients(await fetchArchivedClients());
    } catch (error) {
      logger.error(error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadArchivedClients();
  }, [loadArchivedClients]);

  async function handleRestore(): Promise<void> {
    if (!restoreTarget) {
      return;
    }

    setRestoringClientId(restoreTarget.id);

    try {
      await restoreClient(restoreTarget.id);
      setClients((current) => current.filter((client) => client.id !== restoreTarget.id));
      await Promise.all([loadClients(), loadGroups()]);
      setRestoreTarget(null);
      logger.success(m.settings_archived_clients_restore_success());
    } catch (error) {
      logger.error(error);
    } finally {
      setRestoringClientId(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[24px] font-semibold text-foreground">
        {m.page_archived_clients_title()}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary">
        {m.settings_archived_clients_description()}
      </p>

      <div className="mt-8">
        {isLoading ? (
          <div className="flex min-h-40 items-center justify-center">
            <Loader />
          </div>
        ) : clients.length === 0 ? (
          <div className="rounded-[24px] border border-input bg-background px-5 py-6">
            <p className="text-sm font-semibold text-foreground">
              {m.settings_archived_clients_empty_title()}
            </p>
            <p className="mt-2 text-sm leading-6 text-text-secondary">
              {m.settings_archived_clients_empty_description()}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[24px] border border-input bg-background">
            {clients.map((client) => (
              <div
                key={client.id}
                className="flex flex-col gap-4 border-b border-input/60 px-5 py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <ClientAvatar
                    avatar={client.avatar}
                    name={client.name}
                    seed={client.id}
                    className="size-10"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{client.name}</p>
                    <p className="mt-1 truncate text-sm text-text-secondary">
                      {client.email ?? m.common_no_email()}
                    </p>
                    {client.archivedAt ? (
                      <p className="mt-1 text-xs text-text-tertiary">
                        {m.settings_archived_clients_archived_at({
                          date: formatShortDateTime(client.archivedAt)
                        })}
                      </p>
                    ) : null}
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="self-start sm:self-auto"
                  disabled={restoringClientId === client.id}
                  onClick={() => setRestoreTarget(client)}
                >
                  <Icon icon={ArchiveRestoreIcon} size={16} />
                  {m.common_restore()}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={restoreTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRestoreTarget(null);
        }}
        title={m.settings_archived_clients_restore_confirm_title()}
        description={
          restoreTarget
            ? m.settings_archived_clients_restore_confirm_description({
                name: restoreTarget.name
              })
            : undefined
        }
        confirmLabel={m.common_restore()}
        isLoading={restoringClientId !== null}
        onConfirm={handleRestore}
      />
    </div>
  );
}
