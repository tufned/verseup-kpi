import type { ClientGroupWithMembersDto, OfferingDto } from "@verseup/core";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "~/shared/ui/components/select";
import { m } from "~/paraglide/messages";

interface ClientGroupSelectionFieldsProps {
  selectedGroupOfferings: OfferingDto[];
  groupsByOfferingId: Map<number, ClientGroupWithMembersDto[]>;
  resolvedGroupIdByOfferingId: Record<number, number | null>;
  onChange: (offeringId: number, groupId: number | null) => void;
}

export function ClientGroupSelectionFields({
  selectedGroupOfferings,
  groupsByOfferingId,
  resolvedGroupIdByOfferingId,
  onChange
}: ClientGroupSelectionFieldsProps) {
  if (selectedGroupOfferings.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      {selectedGroupOfferings.map((offering) => {
        const offeringGroups = groupsByOfferingId.get(offering.id) ?? [];
        const selectedGroupId = resolvedGroupIdByOfferingId[offering.id] ?? null;

        return (
          <div key={offering.id} className="space-y-2 rounded-2xl bg-popup-muted/60 p-4">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-popup-foreground">{offering.title}</p>
              <p className="text-xs text-popup-text-muted">{m.student_group_label()}</p>
            </div>

            {offeringGroups.length > 0 ? (
              <Select
                value={selectedGroupId === null ? "none" : String(selectedGroupId)}
                onValueChange={(value) =>
                  onChange(offering.id, value === "none" ? null : Number(value))
                }
              >
                <SelectTrigger variant="dark">
                  <SelectValue placeholder={m.student_group_placeholder()} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{m.student_group_none()}</SelectItem>
                  {offeringGroups.map((group) => (
                    <SelectItem key={group.id} value={String(group.id)}>
                      {group.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-sm text-popup-text-muted">{m.student_groups_empty()}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
