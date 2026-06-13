import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { usePublicStaffStore } from "~/entities/staff";
import { StaffPortalPayroll } from "~/widgets/public-staff-portal";

const staffRouteApi = getRouteApi("/s/$staffToken");

export const Route = createFileRoute("/s/$staffToken/payroll")({
  component: StaffPublicPayrollPage
});

function StaffPublicPayrollPage() {
  const loaderData = staffRouteApi.useLoaderData();
  const storeStaff = usePublicStaffStore((state) => state.staff);
  const staff =
    storeStaff?.publicToken === loaderData?.access?.staff?.publicToken ? storeStaff : null;

  if (!staff) {
    return null;
  }

  return <StaffPortalPayroll staffToken={staff.publicToken} />;
}
