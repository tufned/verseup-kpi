import { InboxIcon, InboxUnreadIcon } from "@hugeicons/core-free-icons";
import type { InboxItemDto } from "@verseup/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchPublicStaffInbox, markPublicStaffNotificationRead } from "~/entities/staff";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import logger from "~/shared/lib/utils/logger";
import { Badge } from "~/shared/ui/components/badge";
import { Icon } from "~/shared/ui/components/icon";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";
import { InboxPanel, type InboxPanelController } from "~/widgets/inbox";

interface StaffInboxControllerResult {
  controller: InboxPanelController;
  unreadCount: number;
}

function useStaffInboxController(staffToken: string): StaffInboxControllerResult {
  const [items, setItems] = useState<InboxItemDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadInbox = useCallback(async () => {
    setIsLoading(true);

    try {
      setItems(await fetchPublicStaffInbox(staffToken));
    } catch (error) {
      logger.error(error);
    } finally {
      setIsLoading(false);
    }
  }, [staffToken]);

  const markReadMany = useCallback(
    async (notificationIds: number[]) => {
      await Promise.all(
        notificationIds.map((notificationId) =>
          markPublicStaffNotificationRead(staffToken, notificationId)
        )
      );
      const notificationIdSet = new Set(notificationIds);
      const readAt = new Date();

      setItems((currentItems) =>
        currentItems.map((item) =>
          notificationIdSet.has(item.notificationId)
            ? {
                ...item,
                isRead: true,
                readAt
              }
            : item
        )
      );
    },
    [staffToken]
  );

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const controller = useMemo<InboxPanelController>(
    () => ({
      items,
      isLoading,
      loadInbox,
      markReadMany
    }),
    [items, isLoading, loadInbox, markReadMany]
  );

  const unreadCount = items.filter((item) => !item.isRead).length;

  return { controller, unreadCount };
}

interface StaffPortalInboxProps {
  staffToken: string;
  timeZone: string;
}

export function StaffInboxNavPopover({ staffToken, timeZone }: StaffPortalInboxProps) {
  const [open, setOpen] = useState(false);
  const { controller, unreadCount } = useStaffInboxController(staffToken);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={m.page_inbox_title()}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-base font-medium text-foreground transition-colors corner-superellipse/1.25 hover:bg-background-secondary cursor-pointer",
            open && "bg-background-secondary"
          )}
        >
          <Icon icon={unreadCount > 0 ? InboxUnreadIcon : InboxIcon} size={18} />
          <span className="flex-1 text-left">{m.page_inbox_title()}</span>
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="h-[23px] min-w-[23px] bg-[#f05154] px-1.5 text-sm corner-superellipse/1.5"
            >
              {unreadCount}
            </Badge>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="start"
        sideOffset={20}
        collisionPadding={16}
        className="w-auto rounded-[34px] border border-white/10 bg-popup-background p-0 shadow-[0_24px_80px_rgba(0,0,0,0.18)]"
      >
        <InboxPanel controller={controller} timeZone={timeZone} onNavigate={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

export function StaffPortalInbox({ staffToken, timeZone }: StaffPortalInboxProps) {
  const { controller } = useStaffInboxController(staffToken);

  return (
    <section className="mt-8 px-4 pb-24 sm:px-6 lg:pb-6">
      <div className="mt-6">
        <h1 className="text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
          {m.page_inbox_title()}
        </h1>
      </div>

      <InboxPanel
        controller={controller}
        timeZone={timeZone}
        className="mt-6 h-[calc(100dvh-9.5rem)] w-full max-w-2xl rounded-[28px] bg-popup-background shadow-xs"
      />
    </section>
  );
}
