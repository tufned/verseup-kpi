import type {
  AppointmentDto,
  ClientDetailDto,
  ClientGroupWithMembersDto,
  InboxItemDto,
  PublicStaffAccessCodeDto,
  PublicStaffAccessDto,
  PublicStaffClientCreateDto,
  PublicStaffClientUpdateDto,
  PublicStaffGroupCreateDto,
  PublicStaffGroupUpdateDto,
  PublicStaffDto,
  PublicStaffPayrollDto,
  PublicStaffUpdateDto
} from "@verseup/core";
import apiClient from "~/shared/lib/api-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";

const routes = API_ROUTES.staff;

const staffPublicApi = {
  async getPublicByToken(token: string): Promise<PublicStaffDto> {
    return apiClient.get<PublicStaffDto>(routes.publicByToken(token), {
      skipAuth: true,
      skipAuthRetry: true,
      skipErrorToast: true
    });
  },

  async getPublicAccess(token: string): Promise<PublicStaffAccessDto> {
    return apiClient.get<PublicStaffAccessDto>(routes.publicAccess(token), {
      skipAuth: true,
      skipAuthRetry: true,
      skipErrorToast: true
    });
  },

  async verifyPublicAccess(token: string, data: PublicStaffAccessCodeDto): Promise<PublicStaffDto> {
    return apiClient.post<PublicStaffDto>(routes.publicAccess(token), data, {
      skipAuth: true,
      skipAuthRetry: true,
      skipErrorToast: true
    });
  },

  async updatePublicByToken(token: string, data: PublicStaffUpdateDto): Promise<PublicStaffDto> {
    return apiClient.patch<PublicStaffDto>(routes.publicByToken(token), data, {
      skipAuth: true,
      skipAuthRetry: true
    });
  },

  async unlinkPublicGoogle(token: string): Promise<PublicStaffDto> {
    return apiClient.post<PublicStaffDto>(routes.publicUnlinkGoogle(token), undefined, {
      skipAuth: true,
      skipAuthRetry: true
    });
  },

  async getPublicPayroll(token: string): Promise<PublicStaffPayrollDto> {
    return apiClient.get<PublicStaffPayrollDto>(routes.publicPayroll(token), {
      skipAuth: true,
      skipAuthRetry: true
    });
  },

  async getPublicInbox(token: string): Promise<InboxItemDto[]> {
    return apiClient.get<InboxItemDto[]>(routes.publicInbox(token), {
      skipAuth: true,
      skipAuthRetry: true
    });
  },

  async markPublicNotificationRead(token: string, notificationId: number): Promise<void> {
    return apiClient.post<void>(routes.publicNotificationRead(token, notificationId), undefined, {
      skipAuth: true,
      skipAuthRetry: true
    });
  },

  async getPublicAppointments(token: string): Promise<AppointmentDto[]> {
    return apiClient.get<AppointmentDto[]>(routes.publicAppointments(token), {
      skipAuth: true,
      skipAuthRetry: true
    });
  },

  async createPublicClient(
    token: string,
    data: PublicStaffClientCreateDto
  ): Promise<ClientDetailDto> {
    return apiClient.post<ClientDetailDto>(routes.publicClients(token), data, {
      skipAuth: true,
      skipAuthRetry: true
    });
  },

  async getPublicClientById(token: string, clientId: number): Promise<ClientDetailDto> {
    return apiClient.get<ClientDetailDto>(routes.publicClientById(token, clientId), {
      skipAuth: true,
      skipAuthRetry: true
    });
  },

  async archivePublicClient(token: string, clientId: number): Promise<void> {
    return apiClient.post<void>(routes.publicClientArchive(token, clientId), undefined, {
      skipAuth: true,
      skipAuthRetry: true
    });
  },

  async updatePublicClientById(
    token: string,
    clientId: number,
    data: PublicStaffClientUpdateDto
  ): Promise<ClientDetailDto> {
    return apiClient.patch<ClientDetailDto>(routes.publicClientById(token, clientId), data, {
      skipAuth: true,
      skipAuthRetry: true
    });
  },

  async getPublicGroupById(token: string, groupId: number): Promise<ClientGroupWithMembersDto> {
    return apiClient.get<ClientGroupWithMembersDto>(routes.publicGroupById(token, groupId), {
      skipAuth: true,
      skipAuthRetry: true
    });
  },

  async createPublicGroup(
    token: string,
    data: PublicStaffGroupCreateDto
  ): Promise<ClientGroupWithMembersDto> {
    return apiClient.post<ClientGroupWithMembersDto>(routes.publicGroups(token), data, {
      skipAuth: true,
      skipAuthRetry: true
    });
  },

  async updatePublicGroupById(
    token: string,
    groupId: number,
    data: PublicStaffGroupUpdateDto
  ): Promise<ClientGroupWithMembersDto> {
    return apiClient.patch<ClientGroupWithMembersDto>(
      routes.publicGroupById(token, groupId),
      data,
      {
        skipAuth: true,
        skipAuthRetry: true
      }
    );
  }
};

export default staffPublicApi;
