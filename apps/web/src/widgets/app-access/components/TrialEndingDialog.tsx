import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { getUserAppAccessState } from "@verseup/core";
import { selectSessionUser, useSessionStore } from "~/features/session/model";
import { m } from "~/paraglide/messages";
import ROUTES from "~/shared/config/app/routes.config";
import { Button } from "~/shared/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "~/shared/ui/components/dialog";

export function TrialEndingDialog() {
  const user = useSessionStore(selectSessionUser);
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const access = useMemo(() => (user ? getUserAppAccessState(user) : null), [user]);
  const storageKey =
    user && access?.endsAt
      ? `verseup:trial-ending:${user.id}:${access.endsAt.toISOString()}`
      : null;

  useEffect(() => {
    if (!user || !access?.shouldShowTrialEndingNotice || !storageKey) {
      setOpen(false);
      return;
    }

    if (location.pathname === ROUTES.upgrade) {
      return;
    }

    if (window.sessionStorage.getItem(storageKey) !== "dismissed") {
      setOpen(true);
    }
  }, [access?.shouldShowTrialEndingNotice, location.pathname, storageKey, user]);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);

    if (!nextOpen && storageKey) {
      window.sessionStorage.setItem(storageKey, "dismissed");
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{m.app_access_trial_popup_title()}</DialogTitle>
          <DialogDescription className="text-popup-text-muted">
            {m.app_access_trial_popup_description()}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost-dark" onClick={() => handleOpenChange(false)}>
            {m.common_close()}
          </Button>
          <Button variant="light" asChild onClick={() => handleOpenChange(false)}>
            <Link to={ROUTES.upgrade}>{m.app_access_trial_popup_action()}</Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
