import type {
  ClientGroupDto,
  ClientGroupCreateDto,
  ClientGroupMemberCreateDto,
  ClientGroupUpdateDto,
  ClientGroupWithMembersDto
} from "@verseup/core";
import apiClient from "~/shared/lib/api-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";

const routes = API_ROUTES.clientGroup;

const clientGroupApi = {
  async getMyGroups(): Promise<ClientGroupWithMembersDto[]> {
    return apiClient.get<ClientGroupWithMembersDto[]>(routes.root);
  },

  async getById(id: number): Promise<ClientGroupWithMembersDto> {
    return apiClient.get<ClientGroupWithMembersDto>(routes.byId(id));
  },

  async create(data: ClientGroupCreateDto): Promise<ClientGroupDto | ClientGroupWithMembersDto> {
    return apiClient.post<ClientGroupDto | ClientGroupWithMembersDto>(routes.root, data);
  },

  async update(
    id: number,
    data: ClientGroupUpdateDto
  ): Promise<ClientGroupDto | ClientGroupWithMembersDto> {
    return apiClient.patch<ClientGroupDto | ClientGroupWithMembersDto>(routes.byId(id), data);
  },

  async remove(id: number): Promise<void> {
    await apiClient.delete(routes.byId(id));
  },

  async addMember(groupId: number, data: ClientGroupMemberCreateDto): Promise<void> {
    await apiClient.post(routes.members(groupId), data);
  },

  async removeMember(groupId: number, clientId: number): Promise<void> {
    await apiClient.delete(routes.removeMember(groupId, clientId));
  }
};

export default clientGroupApi;
