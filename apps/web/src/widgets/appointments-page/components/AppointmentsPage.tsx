import "../styles/appointments-page.css";
import { AppointmentDialog } from "~/entities/appointment";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/shared/ui/components/tabs";
import { m } from "~/paraglide/messages";
import { useAppointmentsPage } from "../hooks/use-appointments-page";
import { AppointmentsWeekTab } from "./AppointmentsWeekTab";

export function AppointmentsPage() {
  const {
    activeTab,
    appointmentActions,
    canUseStaff,
    cancellationPolicyHours,
    createDialog,
    pastWeek,
    setActiveTab,
    setShowInactive,
    showInactive,
    timeZone,
    today,
    upcomingWeek
  } = useAppointmentsPage();

  return (
    <div className="flex h-full flex-col pt-5">
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex flex-1 flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-appointments-page">
          <TabsList variant="line" className="gap-4 p-0">
            <TabsTrigger className="text-lg" value="past">
              {m.appointment_tab_past()}
            </TabsTrigger>
            <TabsTrigger className="text-lg" value="upcoming">
              {m.appointment_tab_upcoming()}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="upcoming" className="mt-0 flex flex-1 flex-col overflow-hidden pb-0!">
          <AppointmentsWeekTab
            {...upcomingWeek}
            {...appointmentActions}
            cancellationPolicyHours={cancellationPolicyHours}
            showInactive={showInactive}
            showStaffAssignments={canUseStaff}
            showStaffFilter={canUseStaff}
            today={today}
            onShowInactiveChange={setShowInactive}
          />
        </TabsContent>

        <TabsContent value="past" className="mt-0 flex flex-1 flex-col overflow-hidden pb-0!">
          <AppointmentsWeekTab
            {...pastWeek}
            {...appointmentActions}
            cancellationPolicyHours={cancellationPolicyHours}
            showInactive={showInactive}
            showStaffAssignments={canUseStaff}
            showStaffFilter={canUseStaff}
            today={today}
            onShowInactiveChange={setShowInactive}
          />
        </TabsContent>
      </Tabs>

      <AppointmentDialog
        open={createDialog.open}
        defaultDate={createDialog.defaultDate}
        defaultStartTime={createDialog.defaultStartTime}
        onOpenChange={createDialog.onOpenChange}
        onSaved={createDialog.onSaved}
        timeZone={timeZone}
      />
    </div>
  );
}
