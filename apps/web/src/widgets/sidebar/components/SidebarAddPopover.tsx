import {
  Add01Icon,
  Calendar02Icon,
  UserAdd01Icon,
  UserGroupIcon
} from "@hugeicons/core-free-icons";
import { m } from "~/paraglide/messages";
import { cn } from "~/shared/lib/utils/cn";
import { OptionsPopover } from "~/shared/ui/components/options-popover";

interface SidebarAddPopoverProps {
  onCreateStudent: () => void;
  onCreateGroup: () => void;
  onCreateAppointment?: () => void;
  createGroupDisabled?: boolean;
  showCreateGroup?: boolean;
  triggerClassName?: string;
}

export function SidebarAddPopover({
  onCreateStudent,
  onCreateGroup,
  onCreateAppointment,
  createGroupDisabled,
  showCreateGroup = true,
  triggerClassName
}: SidebarAddPopoverProps) {
  return (
    <OptionsPopover
      triggerAriaLabel={m.common_create()}
      triggerIcon={Add01Icon}
      triggerClassName={cn(
        "rounded-3xl corner-superellipse/1.25 w-full px-3! py-2! text-primary text-base my-2 [&_svg:not([class*='size-'])]:size-6 shrink-0 [&_svg]:shrink-0 [&_svg]:bg-accent-secondary-color/12 [&_svg]:rounded-full [&_svg]:p-1 [&_svg]:text-accent-secondary-color justify-start hover:ring-2 ring-text-secondary/20",
        triggerClassName
      )}
      side="bottom"
      align="end"
      triggerSize="lg"
      triggerVariant="ghost"
      triggerLabel={m.common_create()}
      sideOffset={8}
      items={[
        {
          key: "create-client",
          label: m.student_new(),
          icon: UserAdd01Icon,
          onSelect: onCreateStudent
        },
        ...(showCreateGroup
          ? [
              {
                key: "create-group",
                label: m.group_new(),
                icon: UserGroupIcon,
                disabled: createGroupDisabled,
                onSelect: onCreateGroup
              }
            ]
          : []),
        ...(onCreateAppointment
          ? [
              {
                key: "create-appointment",
                label: m.appointment_new(),
                icon: Calendar02Icon,
                onSelect: onCreateAppointment
              }
            ]
          : [])
      ]}
    />
  );
}
