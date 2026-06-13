import { Delete01Icon, MoreHorizontalIcon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import type { OfferingDto } from "@verseup/core";
import { m } from "~/paraglide/messages";
import { OptionsPopover } from "~/shared/ui/components/options-popover";

interface OfferingActionsPopoverProps {
  offering: OfferingDto;
  onDelete: (offeringId: number) => Promise<void> | void;
  onEdit: (offering: OfferingDto) => void;
}

export function OfferingActionsPopover({
  offering,
  onDelete,
  onEdit
}: OfferingActionsPopoverProps) {
  return (
    <OptionsPopover
      triggerAriaLabel={m.lesson_types_action_open()}
      triggerIcon={MoreHorizontalIcon}
      items={[
        {
          key: "edit",
          label: m.common_edit(),
          icon: PencilEdit02Icon,
          onSelect: () => onEdit(offering)
        },
        {
          key: "delete",
          label: m.common_delete(),
          icon: Delete01Icon,
          onSelect: () => onDelete(offering.id),
          destructive: true
        }
      ]}
    />
  );
}
