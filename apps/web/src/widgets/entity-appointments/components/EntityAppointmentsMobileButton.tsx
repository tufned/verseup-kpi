import { useState } from "react";
import { Calendar02Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import type { PublicStaffDto } from "@verseup/core";
import { Drawer, DrawerContent, DrawerTitle } from "~/shared/ui/components/drawer";
import { Icon } from "~/shared/ui/components/icon";
import { m } from "~/paraglide/messages";
import { EntityAppointmentsPanel } from "./EntityAppointmentsPanel";

interface Props {
  scope?: { kind: "client"; clientId: number } | { kind: "group"; groupId: number };
  publicStaff?: {
    staff: PublicStaffDto;
    staffToken: string;
  };
}

export function EntityAppointmentsMobileButton({ scope, publicStaff }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={m.entity_appointments_title()}
        className="lg:hidden fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full bg-foreground text-white pl-4 pr-5 h-12 shadow-lg shadow-black/10 hover:opacity-90 transition-opacity corner-superellipse/1.125"
      >
        <Icon icon={Calendar02Icon} size={18} />
        <span className="text-sm font-medium">{m.entity_appointments_title()}</span>
      </button>

      <Drawer direction="right" open={open} onOpenChange={setOpen}>
        <DrawerContent
          className="lg:hidden h-full w-[92vw] max-w-[420px] sm:max-w-[420px]! bg-white p-0 flex flex-col border-l border-border"
          aria-describedby={undefined}
        >
          <DrawerTitle className="sr-only">{m.entity_appointments_title()}</DrawerTitle>
          <div className="flex items-center justify-end px-3 pt-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="p-2 rounded-md corner-superellipse/1.25 hover:bg-background-secondary transition-colors text-text-secondary"
            >
              <Icon icon={Cancel01Icon} size={18} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 pb-6">
            <EntityAppointmentsPanel scope={scope} publicStaff={publicStaff} />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
