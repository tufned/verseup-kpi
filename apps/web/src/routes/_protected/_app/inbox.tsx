import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import ROUTES from "~/shared/config/app/routes.config";

export const Route = createFileRoute("/_protected/_app/inbox")({
  component: InboxPage
});

function InboxPage() {
  const navigate = useNavigate();

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("verseup:open-inbox"));
    void navigate({ to: ROUTES.appointments.index, replace: true });
  }, [navigate]);

  return null;
}
