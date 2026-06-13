import {
  appointmentAvailabilityBlockDtoSchema,
  appointmentDtoSchema,
  appointmentRescheduleResultDtoSchema,
  appointmentSeriesCreateResultDtoSchema,
  appointmentUndoChargeResultDtoSchema,
  clientDtoSchema,
  clientGroupWithMembersDtoSchema,
  clientOfferingDetailsDtoSchema,
  offeringDtoSchema,
  type AppointmentAvailabilityBlockDto,
  type AppointmentCancelDto,
  type AppointmentCreateDto,
  type AppointmentDto,
  type AppointmentMutationScope,
  type AppointmentRescheduleDto,
  type AppointmentRescheduleResultDto,
  type AppointmentSeriesCreateDto,
  type AppointmentSeriesCreateResultDto,
  type AppointmentUndoChargeResultDto,
  type AppointmentUpdateDto,
  type ClientDto,
  type ClientGroupWithMembersDto,
  type ClientOfferingDetailsDto,
  type OfferingDto
} from "@verseup/core";
import { z } from "zod";
import apiClient from "~/shared/lib/api-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";

const routes = API_ROUTES.staff;
const publicOptions = { skipAuth: true, skipAuthRetry: true } as const;

export interface StaffAppointmentCreateContext {
  offerings: OfferingDto[];
  clients: ClientDto[];
  groups: ClientGroupWithMembersDto[];
}

export async function fetchPublicStaffAppointmentById(
  token: string,
  id: number
): Promise<AppointmentDto> {
  const data = await apiClient.get<AppointmentDto>(
    routes.publicAppointmentById(token, id),
    publicOptions
  );
  return appointmentDtoSchema.parse(data);
}

export async function completePublicStaffAppointment(
  token: string,
  id: number
): Promise<AppointmentDto> {
  const data = await apiClient.post<AppointmentDto>(
    routes.publicAppointmentComplete(token, id),
    undefined,
    publicOptions
  );
  return appointmentDtoSchema.parse(data);
}

export async function uncompletePublicStaffAppointment(
  token: string,
  id: number
): Promise<AppointmentDto> {
  const data = await apiClient.post<AppointmentDto>(
    routes.publicAppointmentUncomplete(token, id),
    undefined,
    publicOptions
  );
  return appointmentDtoSchema.parse(data);
}

export async function cancelPublicStaffAppointment(
  token: string,
  id: number,
  payload?: AppointmentCancelDto
): Promise<AppointmentDto> {
  const data = await apiClient.post<AppointmentDto>(
    routes.publicAppointmentCancel(token, id),
    payload ?? {},
    publicOptions
  );
  return appointmentDtoSchema.parse(data);
}

export async function uncancelPublicStaffAppointment(
  token: string,
  id: number
): Promise<AppointmentDto> {
  const data = await apiClient.post<AppointmentDto>(
    routes.publicAppointmentUncancel(token, id),
    undefined,
    publicOptions
  );
  return appointmentDtoSchema.parse(data);
}

export async function reschedulePublicStaffAppointment(
  token: string,
  id: number,
  payload: AppointmentRescheduleDto
): Promise<AppointmentRescheduleResultDto> {
  const data = await apiClient.post<AppointmentRescheduleResultDto>(
    routes.publicAppointmentReschedule(token, id),
    payload,
    publicOptions
  );
  return appointmentRescheduleResultDtoSchema.parse(data);
}

export async function undoPublicStaffAppointmentCharge(
  token: string,
  id: number
): Promise<AppointmentUndoChargeResultDto> {
  const data = await apiClient.post<AppointmentUndoChargeResultDto>(
    routes.publicAppointmentUndoCharge(token, id),
    undefined,
    publicOptions
  );
  return appointmentUndoChargeResultDtoSchema.parse(data);
}

export async function deletePublicStaffAppointment(
  token: string,
  id: number,
  scope?: AppointmentMutationScope
): Promise<void> {
  await apiClient.delete<void>(routes.publicAppointmentById(token, id), {
    ...publicOptions,
    params: scope ? { scope } : undefined
  });
}

export async function updatePublicStaffAppointment(
  token: string,
  id: number,
  payload: AppointmentUpdateDto
): Promise<AppointmentDto> {
  const data = await apiClient.patch<AppointmentDto>(
    routes.publicAppointmentById(token, id),
    payload,
    publicOptions
  );
  return appointmentDtoSchema.parse(data);
}

export async function fetchPublicStaffRescheduleAvailability(
  token: string,
  id: number,
  from: Date,
  to: Date,
  minDurationMinutes?: number
): Promise<AppointmentAvailabilityBlockDto[]> {
  const data = await apiClient.get<AppointmentAvailabilityBlockDto[]>(
    routes.publicAppointmentAvailability(token, id),
    { ...publicOptions, params: { from, to, minDurationMinutes } }
  );
  return z.array(appointmentAvailabilityBlockDtoSchema).parse(data);
}

export async function fetchPublicStaffCreateAvailability(
  token: string,
  from: Date,
  to: Date,
  minDurationMinutes?: number
): Promise<AppointmentAvailabilityBlockDto[]> {
  const data = await apiClient.get<AppointmentAvailabilityBlockDto[]>(
    routes.publicCreateAvailability(token),
    { ...publicOptions, params: { from, to, minDurationMinutes } }
  );
  return z.array(appointmentAvailabilityBlockDtoSchema).parse(data);
}

export async function fetchPublicStaffAppointmentCreateContext(
  token: string
): Promise<StaffAppointmentCreateContext> {
  const data = await apiClient.get<StaffAppointmentCreateContext>(
    routes.publicAppointmentCreateContext(token),
    publicOptions
  );

  return {
    offerings: z.array(offeringDtoSchema).parse(data.offerings),
    clients: z.array(clientDtoSchema).parse(data.clients),
    groups: z.array(clientGroupWithMembersDtoSchema).parse(data.groups)
  };
}

export async function fetchPublicStaffClientOfferings(
  token: string,
  clientId: number
): Promise<ClientOfferingDetailsDto[]> {
  const data = await apiClient.get<ClientOfferingDetailsDto[]>(
    routes.publicClientOfferings(token, clientId),
    publicOptions
  );
  return z.array(clientOfferingDetailsDtoSchema).parse(data);
}

export async function createPublicStaffAppointment(
  token: string,
  payload: AppointmentCreateDto
): Promise<AppointmentDto> {
  const data = await apiClient.post<AppointmentDto>(
    routes.publicAppointments(token),
    payload,
    publicOptions
  );
  return appointmentDtoSchema.parse(data);
}

export async function createPublicStaffRecurringAppointment(
  token: string,
  payload: AppointmentSeriesCreateDto
): Promise<AppointmentSeriesCreateResultDto> {
  const data = await apiClient.post<AppointmentSeriesCreateResultDto>(
    routes.publicAppointmentSeries(token),
    payload,
    publicOptions
  );
  return appointmentSeriesCreateResultDtoSchema.parse(data);
}
