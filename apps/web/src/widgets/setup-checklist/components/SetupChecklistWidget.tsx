import {
  ArrowDown01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  Tick02Icon
} from "@hugeicons/core-free-icons";
import { useNavigate } from "@tanstack/react-router";
import type {
  SetupChecklistAction,
  SetupChecklistItemDto,
  SetupChecklistItemId,
  SetupChecklistSummaryDto
} from "@verseup/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchSetupChecklistSummary, markSetupChecklistAction } from "~/features/setup-checklist";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { cn } from "~/shared/lib/utils/cn";
import {
  openSetupChecklistCreateAppointment,
  openSetupChecklistCreateClient,
  openSetupChecklistCreateGroup,
  SETUP_CHECKLIST_REFRESH_EVENT
} from "~/shared/lib/setup-checklist-events";
import { Icon } from "~/shared/ui/components/icon";

const ITEM_LABELS: Record<SetupChecklistItemId, () => string> = {
  reviewPublicProfile: m.setup_checklist_review_public_profile,
  addGroup: m.setup_checklist_add_group,
  addClient: m.setup_checklist_add_client,
  createAppointment: m.setup_checklist_create_appointment,
  reviewClientPublicPage: m.setup_checklist_review_client_public_page,
  shareClientPublicPage: m.setup_checklist_share_client_public_page,
  reviewAppointment: m.setup_checklist_review_appointment
};

const ITEM_DESCRIPTIONS: Record<SetupChecklistItemId, () => string> = {
  reviewPublicProfile: m.setup_checklist_review_public_profile_description,
  addGroup: m.setup_checklist_add_group_description,
  addClient: m.setup_checklist_add_client_description,
  createAppointment: m.setup_checklist_create_appointment_description,
  reviewClientPublicPage: m.setup_checklist_review_client_public_page_description,
  shareClientPublicPage: m.setup_checklist_share_client_public_page_description,
  reviewAppointment: m.setup_checklist_review_appointment_description
};

const ACTIVE_COLOR = "var(--accent-secondary-color)";
const COMPLETE_COLOR = "var(--status-done)";
const TRACK_COLOR = "rgba(255,255,255,0.16)";

export function SetupChecklistWidget() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<SetupChecklistSummaryDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(true);
  const [activeItemId, setActiveItemId] = useState<SetupChecklistItemId | null>(null);

  const loadSummary = useCallback(async () => {
    setIsLoading(true);

    try {
      setSummary(await fetchSetupChecklistSummary());
    } catch {
      setSummary(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    function handleRefresh() {
      void loadSummary();
    }

    window.addEventListener(SETUP_CHECKLIST_REFRESH_EVENT, handleRefresh);

    return () => {
      window.removeEventListener(SETUP_CHECKLIST_REFRESH_EVENT, handleRefresh);
    };
  }, [loadSummary]);

  const progressPercent = useMemo(() => {
    if (!summary || summary.totalCount === 0) {
      return 0;
    }

    return Math.round((summary.completedCount / summary.totalCount) * 100);
  }, [summary]);

  const progressLabel = summary
    ? m.setup_checklist_progress({
        completed: summary.completedCount.toString(),
        total: summary.totalCount.toString()
      })
    : "0/0";

  const isComplete = Boolean(
    summary && summary.totalCount > 0 && summary.completedCount >= summary.totalCount
  );
  const accentColor = isComplete ? COMPLETE_COLOR : ACTIVE_COLOR;

  async function markAction(action: SetupChecklistAction): Promise<void> {
    setSummary(await markSetupChecklistAction(action));
  }

  async function handleDismissCompleted(): Promise<void> {
    if (!isComplete) {
      return;
    }

    setSummary(await markSetupChecklistAction("dismissSetupChecklist"));
  }

  async function handleItemClick(item: SetupChecklistItemDto): Promise<void> {
    if (!summary) {
      return;
    }

    setActiveItemId(item.id);

    try {
      switch (item.id) {
        case "reviewPublicProfile": {
          await markAction("reviewPublicProfile");
          await navigate({
            to: ROUTES.profile.index,
            params: { publicSlug: summary.targets.userPublicSlug }
          });
          break;
        }

        case "addGroup": {
          if (summary.targets.groupId) {
            await navigate({
              to: ROUTES.groups,
              params: { id: String(summary.targets.groupId) }
            });
          } else {
            openSetupChecklistCreateGroup({ offeringId: summary.targets.groupOfferingId });
          }
          break;
        }

        case "addClient": {
          if (summary.targets.clientId) {
            await navigate({
              to: ROUTES.clients,
              params: { id: String(summary.targets.clientId) }
            });
          } else {
            openSetupChecklistCreateClient();
          }
          break;
        }

        case "createAppointment": {
          if (summary.targets.appointmentId) {
            await navigate({
              to: ROUTES.appointments.index,
              search: ((previous: Record<string, unknown> | undefined) => ({
                ...(previous ?? {}),
                appointment: summary.targets.appointmentId
              })) as never
            });
          } else {
            openSetupChecklistCreateAppointment();
          }
          break;
        }

        case "reviewClientPublicPage": {
          if (summary.targets.clientId) {
            await navigate({
              to: ROUTES.clients,
              params: { id: String(summary.targets.clientId) },
              search: ((previous: Record<string, unknown> | undefined) => ({
                ...(previous ?? {}),
                share: true,
                shareRequest: Date.now().toString()
              })) as never
            });
          } else {
            openSetupChecklistCreateClient();
          }
          break;
        }

        case "shareClientPublicPage": {
          if (summary.targets.clientId) {
            await navigate({
              to: ROUTES.clients,
              params: { id: String(summary.targets.clientId) },
              search: ((previous: Record<string, unknown> | undefined) => ({
                ...(previous ?? {}),
                share: true,
                shareRequest: Date.now().toString()
              })) as never
            });
          } else {
            openSetupChecklistCreateClient();
          }
          break;
        }

        case "reviewAppointment": {
          if (summary.targets.appointmentId) {
            await markAction("reviewAppointment");
            await navigate({
              to: ROUTES.appointments.index,
              search: ((previous: Record<string, unknown> | undefined) => ({
                ...(previous ?? {}),
                appointment: summary.targets.appointmentId
              })) as never
            });
          } else {
            openSetupChecklistCreateAppointment();
          }
          break;
        }
      }
    } finally {
      setActiveItemId(null);
    }
  }

  if (!summary || summary.dismissed) {
    return null;
  }

  return (
    <div className="fixed right-4 bottom-4 z-40 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {isOpen ? (
        <section
          aria-labelledby="setup-checklist-title"
          className="w-[min(368px,calc(100vw-2rem))] overflow-hidden rounded-[24px] bg-popup-background p-3 text-popup-foreground shadow-[0_18px_54px_rgba(0,0,0,0.24)] backdrop-blur-xl corner-superellipse/1.25"
        >
          <div className="flex items-center justify-between gap-3 px-2 pt-1">
            <div className="min-w-0">
              <h2
                id="setup-checklist-title"
                className="truncate text-xl leading-7 font-bold text-popup-foreground"
              >
                {m.setup_checklist_title()}
              </h2>
              <p
                className={cn(
                  "mt-0.5 text-xs font-semibold",
                  isComplete ? "text-status-done" : "text-accent-secondary-color"
                )}
              >
                {isLoading ? m.setup_checklist_loading() : progressLabel}
              </p>
            </div>
            <button
              type="button"
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-popup-text-muted transition-colors hover:bg-popup-muted hover:text-popup-foreground"
              onClick={() => setIsOpen(false)}
              aria-label={m.common_close()}
            >
              <Icon icon={Cancel01Icon} size={18} />
            </button>
          </div>

          <div className="mx-2 mt-4 h-2 overflow-hidden rounded-full bg-white/12">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-500",
                isComplete ? "bg-status-done" : "bg-accent-secondary-color"
              )}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="mt-3 rounded-[16px] bg-popup-muted p-2 corner-superellipse/1.25">
            {summary ? (
              <div className="space-y-1">
                {summary.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={cn(
                      "group flex min-h-11 w-full items-start gap-3 rounded-[12px] px-3 py-2 text-left transition-colors corner-superellipse/1.125 hover:bg-white/15",
                      activeItemId === item.id && "bg-white/15"
                    )}
                    onClick={() => {
                      void handleItemClick(item);
                    }}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full transition-colors",
                        item.done &&
                          (isComplete
                            ? "bg-status-done text-white"
                            : "bg-accent-secondary-color text-white"),
                        !item.done && "bg-white/15 text-transparent"
                      )}
                      aria-hidden="true"
                    >
                      <Icon icon={Tick02Icon} size={14} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block text-[15px] leading-5 font-semibold text-popup-foreground",
                          item.done && "line-through decoration-2 opacity-80"
                        )}
                      >
                        {ITEM_LABELS[item.id]()}
                      </span>
                      <span className="mt-0.5 block text-xs leading-4 font-medium text-popup-text-muted">
                        {ITEM_DESCRIPTIONS[item.id]()}
                      </span>
                    </span>
                    <Icon
                      icon={item.done ? ArrowDown01Icon : ArrowRight01Icon}
                      size={16}
                      className={cn(
                        "mt-1 shrink-0 opacity-0 transition-opacity group-hover:opacity-100",
                        item.done
                          ? isComplete
                            ? "text-status-done"
                            : "text-accent-secondary-color"
                          : "text-popup-text-muted",
                        item.done && "-rotate-90"
                      )}
                    />
                  </button>
                ))}
              </div>
            ) : (
              <p className="px-3 py-5 text-center text-sm text-popup-text-muted">
                {m.setup_checklist_loading()}
              </p>
            )}
          </div>

          {isComplete ? (
            <div className="flex items-center justify-between gap-3 px-3 pt-3 pb-1">
              <p className="min-w-0 text-sm font-semibold text-status-done">
                {m.setup_checklist_all_done()}
              </p>
              <button
                type="button"
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-full bg-status-done px-4 text-sm font-semibold text-white transition-colors hover:bg-status-done/90 corner-superellipse/1.25"
                onClick={() => {
                  void handleDismissCompleted();
                }}
              >
                {m.setup_checklist_dismiss_done()}
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      <button
        type="button"
        className={cn(
          "flex h-[54px] items-center gap-4 rounded-full bg-popup-background px-6 text-[19px] font-medium text-popup-foreground shadow-[0_10px_35px_rgba(0,0,0,0.18)] backdrop-blur-xl transition-transform corner-superellipse/1.25 hover:scale-[1.02] active:scale-[0.99]",
          isComplete ? "ring-1 ring-status-done/40" : "ring-1 ring-accent-secondary-color/30"
        )}
        onClick={() => setIsOpen((current) => !current)}
        aria-label={m.setup_checklist_toggle_label()}
        aria-expanded={isOpen}
      >
        <span>{m.setup_checklist_title()}</span>
        <span
          className="relative flex size-10 shrink-0 items-center justify-center rounded-full"
          style={{
            background: `conic-gradient(${accentColor} ${progressPercent * 3.6}deg, ${TRACK_COLOR} 0deg)`
          }}
          aria-hidden="true"
        >
          <span className="size-6 rounded-full bg-popup-background" />
        </span>
      </button>
    </div>
  );
}
