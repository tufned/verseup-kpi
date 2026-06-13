import type { ClientGroupWithMembersDto } from "@verseup/core";
import {
  addGroupMember,
  removeGroupMember
} from "~/entities/client-group/service/client-group.service";
import { getResponseStatus } from "~/shared/lib/http-errors";
import type { ClientGroupSelection } from "../types/client.types";

function getCurrentClientGroupSelections(
  clientId: number,
  groups: ClientGroupWithMembersDto[]
): ClientGroupSelection[] {
  return groups.flatMap((group) => {
    if (group.offeringId === null) return [];
    if (!group.members.some((member) => member.id === clientId)) return [];

    return [{ offeringId: group.offeringId, groupId: group.id }];
  });
}

async function safelyRemoveGroupMember(groupId: number, clientId: number): Promise<void> {
  try {
    await removeGroupMember(groupId, clientId);
  } catch (error) {
    if (getResponseStatus(error) === 404) return;
    throw error;
  }
}

export async function syncClientGroupSelections(
  clientId: number,
  groups: ClientGroupWithMembersDto[],
  selections: ClientGroupSelection[]
): Promise<void> {
  const currentSelections = getCurrentClientGroupSelections(clientId, groups);
  const desiredGroupIdByOfferingId = new Map(
    selections.map((selection) => [selection.offeringId, selection.groupId])
  );
  const currentGroupIdByOfferingId = new Map(
    currentSelections.map((selection) => [selection.offeringId, selection.groupId])
  );

  const groupsToRemove = currentSelections.filter(
    (selection) => desiredGroupIdByOfferingId.get(selection.offeringId) !== selection.groupId
  );
  const groupsToAdd = selections.filter(
    (selection) =>
      selection.groupId !== null &&
      currentGroupIdByOfferingId.get(selection.offeringId) !== selection.groupId
  );

  await Promise.all(
    groupsToRemove.map((selection) => safelyRemoveGroupMember(selection.groupId!, clientId))
  );
  await Promise.all(groupsToAdd.map((selection) => addGroupMember(selection.groupId!, clientId)));
}
