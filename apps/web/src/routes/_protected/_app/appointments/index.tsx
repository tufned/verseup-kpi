import { createFileRoute } from "@tanstack/react-router";
import { AppointmentsPage } from "~/widgets/appointments-page";

export const Route = createFileRoute("/_protected/_app/appointments/")({
  component: AppointmentsRoute
});

function AppointmentsRoute() {
  return <AppointmentsPage />;
}
