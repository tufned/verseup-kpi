import type { PublicStaffDto } from "@verseup/core";
import "~/widgets/appointments-page/styles/appointments-page.css";
import { AppointmentDialog } from "~/entities/appointment";
import {
  createPublicStaffAppointment,
  createPublicStaffRecurringAppointment,
  fetchPublicStaffAppointmentCreateContext,
  fetchPublicStaffAppointments,
  fetchPublicStaffClientOfferings
} from "~/entities/staff";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/shared/ui/components/tabs";
import { m } from "~/paraglide/messages";
import { AppointmentsWeekTab } from "~/widgets/appointments-page/components/AppointmentsWeekTab";
import { useStaffAppointmentsPage } from "../hooks/use-staff-appointments-page";

interface StaffPortalAppointmentsProps {
  staff: PublicStaffDto;
  staffToken: string;
}

export function StaffPortalAppointments({ staff, staffToken }: StaffPortalAppointmentsProps) {
  const {
    activeTab,
    appointmentActions,
    cancellationPolicyHours,
    createDialog,
    pastWeek,
    setActiveTab,
    setShowInactive,
    showInactive,
    timeZone,
    today,
    upcomingWeek
  } = useStaffAppointmentsPage({ staff, staffToken });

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
            showStaffFilter={false}
            displayMode="publicStaff"
            showInactive={showInactive}
            today={today}
            onShowInactiveChange={setShowInactive}
          />
        </TabsContent>

        <TabsContent value="past" className="mt-0 flex flex-1 flex-col overflow-hidden pb-0!">
          <AppointmentsWeekTab
            {...pastWeek}
            {...appointmentActions}
            cancellationPolicyHours={cancellationPolicyHours}
            showStaffFilter={false}
            displayMode="publicStaff"
            showInactive={showInactive}
            today={today}
            onShowInactiveChange={setShowInactive}
          />
        </TabsContent>
      </Tabs>

      <AppointmentDialog
        open={createDialog.open}
        defaultDate={createDialog.defaultDate}
        defaultStartTime={createDialog.defaultStartTime}
        timeZone={timeZone}
        loadCreateContext={() => fetchPublicStaffAppointmentCreateContext(staffToken)}
        loadClientOfferings={(targetClientId) =>
          fetchPublicStaffClientOfferings(staffToken, targetClientId)
        }
        loadAppointments={() => fetchPublicStaffAppointments(staffToken)}
        createAppointmentOverride={(payload) => createPublicStaffAppointment(staffToken, payload)}
        createRecurringAppointmentOverride={(payload) =>
          createPublicStaffRecurringAppointment(staffToken, payload)
        }
        onOpenChange={createDialog.onOpenChange}
        onSaved={createDialog.onSaved}
      />
    </div>
  );
}
