import { ArrowUpRight01Icon, Copy01Icon, EyeIcon, Link04Icon } from "@hugeicons/core-free-icons";
import { useNavigate } from "@tanstack/react-router";
import type { ClientDetailDto } from "@verseup/core";
import { useEffect, useRef, useState } from "react";
import { markSetupChecklistAction } from "~/features/setup-checklist";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { requestSetupChecklistRefresh } from "~/shared/lib/setup-checklist-events";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";
import { buildClientPageUrl } from "../utils";

interface ClientSharePopoverProps {
  client: ClientDetailDto;
  openShareSignal?: number;
}

export function ClientSharePopover({
  client,
  openShareSignal = 0
}: ClientSharePopoverProps): React.ReactElement {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clientPageUrl = buildClientPageUrl(client.publicToken);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  const cancelClose = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const open = () => {
    cancelClose();
    setIsOpen(true);
  };

  useEffect(() => {
    if (openShareSignal > 0) {
      open();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openShareSignal]);

  const scheduleClose = () => {
    cancelClose();
    closeTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 120);
  };

  const copyToClipboard = async (value: string, successMessage: string) => {
    if (typeof window === "undefined") return;

    try {
      await window.navigator.clipboard.writeText(value);
      logger.success(successMessage);
      void markSetupChecklistAction("shareClientPublicPage")
        .then(() => requestSetupChecklistRefresh())
        .catch(() => {});
      setIsOpen(false);
    } catch {
      logger.error(m.client_link_copy_failed());
    }
  };

  const handleCopyClientLink = () => {
    void copyToClipboard(clientPageUrl, m.client_link_copied());
  };

  const handleCopyClientAccessCode = () => {
    void copyToClipboard(client.publicAccessCode, m.client_link_code_copied());
  };

  const handleCopyClientShareBundle = () => {
    void copyToClipboard(
      m.client_link_share_bundle_text({
        link: clientPageUrl,
        code: client.publicAccessCode
      }),
      m.client_link_bundle_copied()
    );
  };

  const handlePreviewClientPage = async () => {
    setIsOpen(false);

    try {
      await markSetupChecklistAction("reviewClientPublicPage");
      requestSetupChecklistRefresh();
    } catch {
      // Preview should still work if checklist state cannot be updated.
    }

    await navigate({
      to: ROUTES.clientPage,
      params: { clientToken: client.publicToken }
    });
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <div onMouseEnter={open} onMouseLeave={scheduleClose}>
        <PopoverTrigger asChild>
          <Button type="button" size="sm">
            <Icon icon={Link04Icon} size={18} />
            {m.client_link_copy()}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          side="bottom"
          className="w-80"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onMouseEnter={open}
          onMouseLeave={scheduleClose}
        >
          <div className="flex flex-col gap-2">
            <ShareValueBlock
              label={m.client_link_url_label()}
              value={clientPageUrl}
              copyLabel={m.client_link_copy_link()}
              onCopy={handleCopyClientLink}
            />
            <ShareValueBlock
              label={m.client_link_access_code_label()}
              value={client.publicAccessCode}
              copyLabel={m.client_link_copy_code()}
              onCopy={handleCopyClientAccessCode}
              valueClassName="font-mono text-base font-semibold tracking-widest"
            />
          </div>
          <Button
            type="button"
            variant="ghost-dark"
            size="sm"
            className="mt-1 w-full justify-start"
            onClick={handleCopyClientShareBundle}
          >
            <Icon icon={Copy01Icon} size={16} />
            {m.client_link_copy_bundle()}
          </Button>
          <Button
            type="button"
            variant="light"
            size="sm"
            className="mt-1 w-full border border-[#e5e8ef] text-[#1f2d44] shadow-sm justify-between gap-2"
            onClick={() => {
              void handlePreviewClientPage();
            }}
          >
            <div className="flex items-center gap-2">
              <Icon icon={EyeIcon} size={16} />
              {m.client_link_preview()}
            </div>
            <Icon icon={ArrowUpRight01Icon} size={16} className="text-popup-text-muted" />
          </Button>
        </PopoverContent>
      </div>
    </Popover>
  );
}

interface ShareValueBlockProps {
  label: string;
  value: string;
  copyLabel: string;
  onCopy: () => void;
  valueClassName?: string;
}

function ShareValueBlock({
  label,
  value,
  copyLabel,
  onCopy,
  valueClassName
}: ShareValueBlockProps) {
  return (
    <div className="flex items-center gap-2 rounded-[14px] bg-popup-muted px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-popup-text-muted">{label}</p>
        <p className={`mt-1 truncate text-sm text-popup-foreground ${valueClassName ?? ""}`}>
          {value}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost-dark"
        size="icon-sm"
        className="shrink-0"
        onClick={onCopy}
        aria-label={copyLabel}
      >
        <Icon icon={Copy01Icon} size={16} />
      </Button>
    </div>
  );
}
