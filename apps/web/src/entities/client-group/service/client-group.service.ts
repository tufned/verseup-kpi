import {
  clientDtoSchema,
  clientGroupCreateDtoSchema,
  clientGroupDtoSchema,
  clientGroupMapper,
  clientGroupUpdateDtoSchema,
  clientGroupWithMembersDtoSchema,
  type ClientDto,
  type ClientGroupCreateDto,
  type ClientGroupUpdateDto,
  type ClientGroupWithMembersDto
} from "@verseup/core";
import clientGroupApi from "../api/client-group.api";
import clientGroupFormMapper from "../mappers/client-group-form.mapper";
import type { ClientGroupFormValues } from "../types/client-group.types";

export type SavedClientGroupAction = "created" | "updated";

export interface SavedClientGroupResult {
  group: ClientGroupWithMembersDto;
  action: SavedClientGroupAction;
}

function normalizeGroupResponse(
  response: unknown,
  options?: { members?: ClientDto[] }
): ClientGroupWithMembersDto {
  const withMembersResult = clientGroupWithMembersDtoSchema.safeParse(response);

  if (withMembersResult.success) {
    return withMembersResult.data;
  }

  const group = clientGroupDtoSchema.parse(response);
  const members = (options?.members ?? []).map((member) => clientDtoSchema.parse(member));

  return {
    ...group,
    staff: null,
    members
  };
}

export async function fetchMyGroups(): Promise<ClientGroupWithMembersDto[]> {
  const response = await clientGroupApi.getMyGroups();
  return response.map((group) => clientGroupWithMembersDtoSchema.parse(group));
}

export async function fetchClientGroupById(id: number): Promise<ClientGroupWithMembersDto> {
  const response = await clientGroupApi.getById(id);
  return clientGroupWithMembersDtoSchema.parse(response);
}

export async function createClientGroup(
  payload: ClientGroupCreateDto
): Promise<ClientGroupWithMembersDto> {
  const requestData = clientGroupCreateDtoSchema.parse(clientGroupMapper.toCreateDTO(payload));
  const response = await clientGroupApi.create(requestData);
  return normalizeGroupResponse(response);
}

export async function updateClientGroup(
  id: number,
  payload: ClientGroupUpdateDto,
  options?: { members?: ClientDto[] }
): Promise<ClientGroupWithMembersDto> {
  const requestData = clientGroupUpdateDtoSchema.parse(clientGroupMapper.toUpdateDTO(payload));
  const response = await clientGroupApi.update(id, requestData);
  return normalizeGroupResponse(response, options);
}

export async function deleteClientGroup(id: number): Promise<void> {
  await clientGroupApi.remove(id);
}

export async function addGroupMember(groupId: number, clientId: number): Promise<void> {
  await clientGroupApi.addMember(groupId, { clientId });
}

export async function removeGroupMember(groupId: number, clientId: number): Promise<void> {
  await clientGroupApi.removeMember(groupId, clientId);
}

export async function saveClientGroupFromForm(
  values: ClientGroupFormValues,
  existing: ClientGroupWithMembersDto | null,
  selectedClientIds: ReadonlySet<number>
): Promise<SavedClientGroupResult> {
  if (existing) {
    const savedGroup = await updateClientGroup(
      existing.id,
      clientGroupFormMapper.toUpdateDto(values)
    );

    const existingMemberIds = new Set(savedGroup.members.map((member) => member.id));
    const toAdd = [...selectedClientIds].filter((id) => !existingMemberIds.has(id));
    const toRemove = [...existingMemberIds].filter((id) => !selectedClientIds.has(id));

    await Promise.all([
      ...toAdd.map((clientId) => addGroupMember(existing.id, clientId)),
      ...toRemove.map((clientId) => removeGroupMember(existing.id, clientId))
    ]);

    const finalGroup = await fetchClientGroupById(savedGroup.id);
    return { group: finalGroup, action: "updated" };
  }

  const created = await createClientGroup(clientGroupFormMapper.toCreateDto(values));

  await Promise.all([...selectedClientIds].map((clientId) => addGroupMember(created.id, clientId)));

  const finalGroup = await fetchClientGroupById(created.id);
  return { group: finalGroup, action: "created" };
}
