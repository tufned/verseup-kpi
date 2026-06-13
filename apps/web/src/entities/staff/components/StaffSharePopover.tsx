import { Copy01Icon, Link04Icon } from "@hugeicons/core-free-icons";
import type { StaffDetailDto } from "@verseup/core";
import { useEffect, useRef, useState } from "react";
import { m } from "~/paraglide/messages";
import { SITE_URL } from "~/shared/config/constants/seo";
import logger from "~/shared/lib/utils/logger";
import { Button } from "~/shared/ui/components/button";
import { Icon } from "~/shared/ui/components/icon";
import { Popover, PopoverContent, PopoverTrigger } from "~/shared/ui/components/popover";

interface StaffSharePopoverProps {
  staff: StaffDetailDto;
}

export function StaffSharePopover({ staff }: StaffSharePopoverProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const staffPageUrl = `${SITE_URL}/s/${staff.publicToken}`;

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
      setIsOpen(false);
    } catch {
      logger.error(m.client_link_copy_failed());
    }
  };

  const handleCopyStaffLink = () => {
    void copyToClipboard(staffPageUrl, m.staff_portal_link_copied());
  };

  const handleCopyStaffAccessCode = () => {
    void copyToClipboard(staff.publicAccessCode, m.staff_portal_code_copied());
  };

  const handleCopyStaffShareBundle = () => {
    void copyToClipboard(
      `${m.staff_portal_link_label()}: ${staffPageUrl}\n${m.staff_portal_code_label()}: ${
        staff.publicAccessCode
      }`,
      m.staff_portal_link_copied()
    );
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
              label={m.staff_portal_link_label()}
              value={staffPageUrl}
              copyLabel={m.client_link_copy_link()}
              onCopy={handleCopyStaffLink}
            />
            <ShareValueBlock
              label={m.staff_portal_code_label()}
              value={staff.publicAccessCode}
              copyLabel={m.client_link_copy_code()}
              onCopy={handleCopyStaffAccessCode}
              valueClassName="font-mono text-base font-semibold tracking-widest"
            />
          </div>
          <Button
            type="button"
            variant="ghost-dark"
            size="sm"
            className="mt-1 w-full justify-start"
            onClick={handleCopyStaffShareBundle}
          >
            <Icon icon={Copy01Icon} size={16} />
            {m.client_link_copy_bundle()}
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
