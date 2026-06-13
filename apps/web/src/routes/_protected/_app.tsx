import { Outlet, createFileRoute } from "@tanstack/react-router";
import { getUserAppAccessState } from "@verseup/core";
import { selectSessionUser, useSessionStore } from "~/features/session/model";
import { TrialEndingDialog } from "~/widgets/app-access";
import {
  AppointmentDetailDrawerHost,
  parseAppointmentSearchParam
} from "~/widgets/appointment-details";
import { Sidebar } from "~/widgets/sidebar";

interface ProtectedAppSearch {
  appointment?: number;
}

export const Route = createFileRoute("/_protected/_app")({
  validateSearch: (search: Record<string, unknown>): ProtectedAppSearch => {
    const appointment = parseAppointmentSearchParam(search);
    return appointment ? { appointment } : {};
  },
  component: AppLayout
});

function AppLayout() {
  const user = useSessionStore(selectSessionUser);
  const canUseStaff = user ? getUserAppAccessState(user).hasTeamsAccess : false;

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
      <TrialEndingDialog />
      <AppointmentDetailDrawerHost options={{ showStaffAssignment: canUseStaff }} />
    </div>
  );
}
