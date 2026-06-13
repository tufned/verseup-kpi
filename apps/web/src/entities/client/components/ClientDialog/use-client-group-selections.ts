import { useMemo } from "react";
import { OfferingBillingMode, OfferingType, type OfferingDto } from "@verseup/core";
import type { ClientGroupSelection } from "../../types/client.types";

export interface ClientDialogGroupOption {
  id: number;
  title: string;
  offeringId: number | null;
  members: Array<{ id: number }>;
}

type OfferingGroupSelectionOption = Pick<OfferingDto, "id" | "type" | "billingMode">;

function buildExistingSelectionMap(
  clientId: number | null,
  groups: ClientDialogGroupOption[]
): Record<number, number | null> {
  if (clientId === null) return {};

  return groups.reduce<Record<number, number | null>>((accumulator, group) => {
    if (group.offeringId === null) return accumulator;
    if (!group.members.some((member) => member.id === clientId)) return accumulator;

    accumulator[group.offeringId] = group.id;
    return accumulator;
  }, {});
}

function buildGroupsByOfferingId(
  groups: ClientDialogGroupOption[]
): Map<number, ClientDialogGroupOption[]> {
  const byOfferingId = new Map<number, ClientDialogGroupOption[]>();

  for (const group of groups) {
    if (group.offeringId === null) continue;

    const bucket = byOfferingId.get(group.offeringId) ?? [];
    bucket.push(group);
    byOfferingId.set(group.offeringId, bucket);
  }

  return byOfferingId;
}

interface UseClientGroupSelectionsArgs {
  clientId: number | null;
  groups: ClientDialogGroupOption[];
  availableOfferings: OfferingGroupSelectionOption[];
  watchedOfferingIds: number[];
  overrides: Record<number, number | null>;
}

interface UseClientGroupSelectionsResult {
  selectedGroupOfferings: OfferingGroupSelectionOption[];
  groupsByOfferingId: Map<number, ClientDialogGroupOption[]>;
  resolvedGroupIdByOfferingId: Record<number, number | null>;
  groupSelections: ClientGroupSelection[];
}

export function useClientGroupSelections({
  clientId,
  groups,
  availableOfferings,
  watchedOfferingIds,
  overrides
}: UseClientGroupSelectionsArgs): UseClientGroupSelectionsResult {
  const existingSelectionMap = useMemo(
    () => buildExistingSelectionMap(clientId, groups),
    [clientId, groups]
  );
  const groupsByOfferingId = useMemo(() => buildGroupsByOfferingId(groups), [groups]);
  const selectedGroupOfferings = useMemo(
    () =>
      availableOfferings.filter(
        (offering) =>
          offering.type === OfferingType.Group &&
          watchedOfferingIds.includes(offering.id) &&
          offering.billingMode === OfferingBillingMode.Package
      ),
    [availableOfferings, watchedOfferingIds]
  );
  const resolvedGroupIdByOfferingId = useMemo(
    () =>
      selectedGroupOfferings.reduce<Record<number, number | null>>((accumulator, offering) => {
        const hasOverride = Object.prototype.hasOwnProperty.call(overrides, offering.id);
        accumulator[offering.id] = hasOverride
          ? (overrides[offering.id] ?? null)
          : (existingSelectionMap[offering.id] ?? null);
        return accumulator;
      }, {}),
    [existingSelectionMap, overrides, selectedGroupOfferings]
  );
  const groupSelections = useMemo<ClientGroupSelection[]>(
    () =>
      selectedGroupOfferings.map((offering) => ({
        offeringId: offering.id,
        groupId: resolvedGroupIdByOfferingId[offering.id] ?? null
      })),
    [resolvedGroupIdByOfferingId, selectedGroupOfferings]
  );

  return {
    selectedGroupOfferings,
    groupsByOfferingId,
    resolvedGroupIdByOfferingId,
    groupSelections
  };
}
