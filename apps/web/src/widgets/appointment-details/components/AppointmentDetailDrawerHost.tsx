import { useCallback, useEffect } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { markSetupChecklistAction } from "~/features/setup-checklist";
import { requestSetupChecklistRefresh } from "~/shared/lib/setup-checklist-events";
import type { AppointmentDetailOptions } from "../model/appointment-detail.types";
import { APPOINTMENT_SEARCH_PARAM, parseAppointmentSearchParam } from "../lib/appointment-search";
import { AppointmentDetailPage } from "./AppointmentDetailPage";

interface AppointmentDetailDrawerHostProps {
  options?: AppointmentDetailOptions;
}

export function AppointmentDetailDrawerHost({ options }: AppointmentDetailDrawerHostProps) {
  const search = useSearch({ strict: false }) as Record<string, unknown> | undefined;
  const navigate = useNavigate();
  const appointmentId = parseAppointmentSearchParam(search);
  const mode = options?.mode ?? "private";

  useEffect(() => {
    if (!appointmentId || mode !== "private") {
      return;
    }

    void markSetupChecklistAction("reviewAppointment")
      .then(() => requestSetupChecklistRefresh())
      .catch(() => {});
  }, [appointmentId, mode]);

  const handleClose = useCallback(() => {
    void navigate({
      to: ".",
      search: ((previous: Record<string, unknown> | undefined) => {
        if (!previous) return {};
        const next = { ...previous };
        delete next[APPOINTMENT_SEARCH_PARAM];
        return next;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      }) as any,
      replace: true
    });
  }, [navigate]);

  if (!appointmentId) {
    return null;
  }

  return (
    <AppointmentDetailPage
      key={appointmentId}
      appointmentId={appointmentId}
      options={{ ...options, onAfterDelete: handleClose }}
      onClose={handleClose}
    />
  );
}
