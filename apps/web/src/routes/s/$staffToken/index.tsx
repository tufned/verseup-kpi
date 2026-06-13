import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { usePublicStaffStore } from "~/entities/staff";
import { StaffPortalAppointments } from "~/widgets/public-staff-portal";

const staffRouteApi = getRouteApi("/s/$staffToken");

export const Route = createFileRoute("/s/$staffToken/")({
  component: StaffPublicAppointmentsPage
});

function StaffPublicAppointmentsPage() {
  const loaderData = staffRouteApi.useLoaderData();
  const storeStaff = usePublicStaffStore((state) => state.staff);
  const staff =
    storeStaff?.publicToken === loaderData?.access?.staff?.publicToken ? storeStaff : null;

  if (!staff) {
    return null;
  }

  return <StaffPortalAppointments staff={staff} staffToken={staff.publicToken} />;
}
