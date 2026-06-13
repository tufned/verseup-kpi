import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { usePublicStaffStore } from "~/entities/staff";
import { StaffPortalInbox } from "~/widgets/public-staff-portal";

const staffRouteApi = getRouteApi("/s/$staffToken");

export const Route = createFileRoute("/s/$staffToken/inbox")({
  component: StaffPublicInboxPage
});

function StaffPublicInboxPage() {
  const loaderData = staffRouteApi.useLoaderData();
  const storeStaff = usePublicStaffStore((state) => state.staff);
  const staff =
    storeStaff?.publicToken === loaderData?.access?.staff?.publicToken ? storeStaff : null;

  if (!staff) {
    return null;
  }

  return <StaffPortalInbox staffToken={staff.publicToken} timeZone={staff.timeZone} />;
}
