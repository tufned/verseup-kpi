import {
  appointmentDtoSchema,
  clientDetailDtoSchema,
  clientGroupWithMembersDtoSchema,
  inboxItemDtoSchema,
  publicStaffAccessCodeDtoSchema,
  publicStaffClientCreateDtoSchema,
  publicStaffClientUpdateDtoSchema,
  publicStaffGroupCreateDtoSchema,
  publicStaffGroupUpdateDtoSchema,
  publicStaffAccessDtoSchema,
  publicStaffDtoSchema,
  publicStaffPayrollDtoSchema,
  publicStaffUpdateDtoSchema,
  type AppointmentDto,
  type ClientDetailDto,
  type ClientGroupWithMembersDto,
  type InboxItemDto,
  type PublicStaffAccessCodeDto,
  type PublicStaffAccessDto,
  type PublicStaffClientCreateDto,
  type PublicStaffClientUpdateDto,
  type PublicStaffGroupCreateDto,
  type PublicStaffGroupUpdateDto,
  type PublicStaffDto,
  type PublicStaffPayrollDto,
  type PublicStaffUpdateDto
} from "@verseup/core";
import staffPublicApi from "../api/staff-public.api";

export async function fetchPublicStaff(token: string): Promise<PublicStaffDto> {
  const response = await staffPublicApi.getPublicByToken(token);
  return publicStaffDtoSchema.parse(response);
}

export async function fetchPublicStaffAccess(token: string): Promise<PublicStaffAccessDto> {
  const response = await staffPublicApi.getPublicAccess(token);
  return publicStaffAccessDtoSchema.parse(response);
}

export async function verifyPublicStaffAccess(
  token: string,
  payload: PublicStaffAccessCodeDto
): Promise<PublicStaffDto> {
  const requestData = publicStaffAccessCodeDtoSchema.parse(payload);
  const response = await staffPublicApi.verifyPublicAccess(token, requestData);

  return publicStaffDtoSchema.parse(response);
}

export async function updatePublicStaffByToken(
  token: string,
  payload: PublicStaffUpdateDto
): Promise<PublicStaffDto> {
  const requestData = publicStaffUpdateDtoSchema.parse(payload);
  const response = await staffPublicApi.updatePublicByToken(token, requestData);

  return publicStaffDtoSchema.parse(response);
}

export async function unlinkPublicStaffGoogleIdentity(token: string): Promise<PublicStaffDto> {
  const response = await staffPublicApi.unlinkPublicGoogle(token);
  return publicStaffDtoSchema.parse(response);
}

export async function fetchPublicStaffAppointments(token: string): Promise<AppointmentDto[]> {
  const response = await staffPublicApi.getPublicAppointments(token);
  return response.map((appointment) => appointmentDtoSchema.parse(appointment));
}

export async function fetchPublicStaffPayroll(token: string): Promise<PublicStaffPayrollDto> {
  const response = await staffPublicApi.getPublicPayroll(token);
  return publicStaffPayrollDtoSchema.parse(response);
}

export async function fetchPublicStaffInbox(token: string): Promise<InboxItemDto[]> {
  const response = await staffPublicApi.getPublicInbox(token);
  return response.map((item) => inboxItemDtoSchema.parse(item));
}

export async function markPublicStaffNotificationRead(
  token: string,
  notificationId: number
): Promise<void> {
  await staffPublicApi.markPublicNotificationRead(token, notificationId);
}

export async function fetchPublicStaffClientById(
  token: string,
  clientId: number
): Promise<ClientDetailDto> {
  const response = await staffPublicApi.getPublicClientById(token, clientId);
  return clientDetailDtoSchema.parse(response);
}

export async function createPublicStaffClient(
  token: string,
  payload: PublicStaffClientCreateDto
): Promise<ClientDetailDto> {
  const requestData = publicStaffClientCreateDtoSchema.parse(payload);
  const response = await staffPublicApi.createPublicClient(token, requestData);
  return clientDetailDtoSchema.parse(response);
}

export async function archivePublicStaffClient(token: string, clientId: number): Promise<void> {
  await staffPublicApi.archivePublicClient(token, clientId);
}

export async function updatePublicStaffClientById(
  token: string,
  clientId: number,
  payload: PublicStaffClientUpdateDto
): Promise<ClientDetailDto> {
  const requestData = publicStaffClientUpdateDtoSchema.parse(payload);
  const response = await staffPublicApi.updatePublicClientById(token, clientId, requestData);
  return clientDetailDtoSchema.parse(response);
}

export async function fetchPublicStaffGroupById(
  token: string,
  groupId: number
): Promise<ClientGroupWithMembersDto> {
  const response = await staffPublicApi.getPublicGroupById(token, groupId);
  return clientGroupWithMembersDtoSchema.parse(response);
}

export async function createPublicStaffGroup(
  token: string,
  payload: PublicStaffGroupCreateDto
): Promise<ClientGroupWithMembersDto> {
  const requestData = publicStaffGroupCreateDtoSchema.parse(payload);
  const response = await staffPublicApi.createPublicGroup(token, requestData);
  return clientGroupWithMembersDtoSchema.parse(response);
}

export async function updatePublicStaffGroupById(
  token: string,
  groupId: number,
  payload: PublicStaffGroupUpdateDto
): Promise<ClientGroupWithMembersDto> {
  const requestData = publicStaffGroupUpdateDtoSchema.parse(payload);
  const response = await staffPublicApi.updatePublicGroupById(token, groupId, requestData);
  return clientGroupWithMembersDtoSchema.parse(response);
}
