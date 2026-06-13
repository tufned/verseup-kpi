import {
  appointmentAvailabilityBlockDtoSchema,
  appointmentCancelDtoSchema,
  appointmentDtoSchema,
  appointmentRescheduleDtoSchema,
  appointmentRescheduleResultDtoSchema,
  appointmentSeriesCreateResultDtoSchema,
  appointmentUndoChargeResultDtoSchema,
  type AppointmentCancelDto,
  type AppointmentDto,
  type AppointmentCreateDto,
  type AppointmentMutationScope,
  type AppointmentRescheduleDto,
  type AppointmentRescheduleResultDto,
  type AppointmentSeriesCreateDto,
  type AppointmentSeriesCreateResultDto,
  type AppointmentUndoChargeResultDto,
  type AppointmentUpdateDto
} from "@verseup/core";
import { z } from "zod";
import appointmentApi from "../api/appointment.api";

export async function fetchAppointments(from: Date, to: Date): Promise<AppointmentDto[]> {
  const data = await appointmentApi.list({ from, to });
  return z.array(appointmentDtoSchema).parse(data);
}

export async function fetchAppointmentsByClient(clientId: number): Promise<AppointmentDto[]> {
  const data = await appointmentApi.list({ clientId });
  return z.array(appointmentDtoSchema).parse(data);
}

export async function fetchAppointmentsByGroup(groupId: number): Promise<AppointmentDto[]> {
  const data = await appointmentApi.list({ groupId });
  return z.array(appointmentDtoSchema).parse(data);
}

export async function fetchPublicClientAppointments(
  clientToken: string
): Promise<AppointmentDto[]> {
  const data = await appointmentApi.listPublicByClientToken(clientToken);
  return z.array(appointmentDtoSchema).parse(data);
}

export async function fetchPublicClientAppointmentById(
  clientToken: string,
  id: number
): Promise<AppointmentDto> {
  const data = await appointmentApi.findPublicByClientToken(clientToken, id);
  return appointmentDtoSchema.parse(data);
}

export async function fetchAppointmentAvailability(
  from: Date,
  to: Date,
  minDurationMinutes?: number,
  staffId?: number
) {
  const data = await appointmentApi.listAvailability({ from, to, minDurationMinutes, staffId });
  return z.array(appointmentAvailabilityBlockDtoSchema).parse(data);
}

export async function fetchPublicClientAppointmentAvailability(
  clientToken: string,
  id: number,
  from: Date,
  to: Date,
  minDurationMinutes?: number
) {
  const data = await appointmentApi.listPublicAvailabilityByClientToken(clientToken, id, {
    from,
    to,
    minDurationMinutes
  });
  return z.array(appointmentAvailabilityBlockDtoSchema).parse(data);
}

export async function fetchPublicClientOfferingAppointmentAvailability(
  clientToken: string,
  clientOfferingId: number,
  from: Date,
  to: Date,
  minDurationMinutes?: number
) {
  const data = await appointmentApi.listPublicClientOfferingAvailabilityByClientToken(
    clientToken,
    clientOfferingId,
    {
      from,
      to,
      minDurationMinutes
    }
  );
  return z.array(appointmentAvailabilityBlockDtoSchema).parse(data);
}

export async function fetchAppointmentById(id: number): Promise<AppointmentDto> {
  const data = await appointmentApi.findById(id);
  return appointmentDtoSchema.parse(data);
}

export async function createAppointment(payload: AppointmentCreateDto): Promise<AppointmentDto> {
  const data = await appointmentApi.create(payload);
  return appointmentDtoSchema.parse(data);
}

export async function createRecurringAppointment(
  payload: AppointmentSeriesCreateDto
): Promise<AppointmentSeriesCreateResultDto> {
  const data = await appointmentApi.createSeries(payload);
  return appointmentSeriesCreateResultDtoSchema.parse(data);
}

export async function updateAppointment(
  id: number,
  payload: AppointmentUpdateDto
): Promise<AppointmentDto> {
  const data = await appointmentApi.update(id, payload);
  return appointmentDtoSchema.parse(data);
}

export async function completeAppointment(id: number): Promise<AppointmentDto> {
  const data = await appointmentApi.complete(id);
  return appointmentDtoSchema.parse(data);
}

export async function uncompleteAppointment(id: number): Promise<AppointmentDto> {
  const data = await appointmentApi.uncomplete(id);
  return appointmentDtoSchema.parse(data);
}

export async function cancelAppointment(
  id: number,
  payload?: AppointmentCancelDto
): Promise<AppointmentDto> {
  const requestData = payload ? appointmentCancelDtoSchema.parse(payload) : undefined;
  const data = await appointmentApi.cancel(id, requestData);
  return appointmentDtoSchema.parse(data);
}

export async function cancelPublicClientAppointment(
  clientToken: string,
  id: number,
  payload?: AppointmentCancelDto
): Promise<AppointmentDto> {
  const requestData = payload ? appointmentCancelDtoSchema.parse(payload) : undefined;
  const data = await appointmentApi.cancelPublicByClientToken(clientToken, id, requestData);
  return appointmentDtoSchema.parse(data);
}

export async function reschedulePublicClientAppointment(
  clientToken: string,
  id: number,
  payload: AppointmentRescheduleDto
): Promise<AppointmentRescheduleResultDto> {
  const requestData = appointmentRescheduleDtoSchema.parse(payload);
  const data = await appointmentApi.reschedulePublicByClientToken(clientToken, id, requestData);
  return appointmentRescheduleResultDtoSchema.parse(data);
}

export async function createPublicClientAppointment(
  clientToken: string,
  clientOfferingId: number,
  payload: AppointmentRescheduleDto
): Promise<AppointmentDto> {
  const requestData = appointmentRescheduleDtoSchema.parse(payload);
  const data = await appointmentApi.createPublicByClientOfferingToken(
    clientToken,
    clientOfferingId,
    requestData
  );
  return appointmentDtoSchema.parse(data);
}

export async function uncancelAppointment(id: number): Promise<AppointmentDto> {
  const data = await appointmentApi.uncancel(id);
  return appointmentDtoSchema.parse(data);
}

export async function rescheduleAppointment(
  id: number,
  payload: AppointmentRescheduleDto
): Promise<AppointmentRescheduleResultDto> {
  const requestData = appointmentRescheduleDtoSchema.parse(payload);
  const data = await appointmentApi.reschedule(id, requestData);
  return appointmentRescheduleResultDtoSchema.parse(data);
}

export async function undoAppointmentCharge(id: number): Promise<AppointmentUndoChargeResultDto> {
  const data = await appointmentApi.undoCharge(id);
  return appointmentUndoChargeResultDtoSchema.parse(data);
}

export async function deleteAppointment(
  id: number,
  scope?: AppointmentMutationScope
): Promise<void> {
  await appointmentApi.remove(id, scope);
}
