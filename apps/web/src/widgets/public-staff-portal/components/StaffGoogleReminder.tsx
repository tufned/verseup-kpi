import { m } from "~/paraglide/messages";
import { Button } from "~/shared/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";
import { TopNoticeBar } from "~/shared/ui/components/top-notice-bar";

interface StaffGoogleReminderBarProps {
  googleLinkUrl: string;
}

export function StaffGoogleReminderBar({ googleLinkUrl }: StaffGoogleReminderBarProps) {
  return (
    <TopNoticeBar variant="warning">
      <span>{m.staff_portal_google_reminder_notice()}</span>{" "}
      <a href={googleLinkUrl} className="font-semibold underline underline-offset-4">
        {m.staff_portal_settings_google_link()}
      </a>
    </TopNoticeBar>
  );
}

interface StaffGoogleLinkPromptProps {
  googleLinkUrl: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function StaffGoogleLinkPrompt({
  googleLinkUrl,
  isOpen,
  onOpenChange
}: StaffGoogleLinkPromptProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 p-8 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-popup-foreground">
            {m.staff_portal_google_link_prompt_title()}
          </DialogTitle>
          <DialogDescription className="text-sm leading-6 text-popup-text-muted">
            {m.staff_portal_google_link_prompt_description()}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="pt-2">
          <DialogClose asChild>
            <Button type="button" variant="outline-dark">
              {m.common_cancel()}
            </Button>
          </DialogClose>
          <Button asChild variant="light">
            <a href={googleLinkUrl}>
              <img src="/icons/google.svg" alt="" className="size-5" />
              {m.staff_portal_settings_google_link()}
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
