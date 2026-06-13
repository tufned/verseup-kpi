import {
  staffAssignableTargetDtoSchema,
  staffCreateDtoSchema,
  staffDetailDtoSchema,
  staffEarningCreateDtoSchema,
  staffEarningDtoSchema,
  staffListItemDtoSchema,
  staffOfferingRateUpdateDtoSchema,
  staffUpdateDtoSchema,
  type StaffAssignableTargetDto,
  type StaffAssignmentMutationDto,
  type StaffDetailDto,
  type StaffEarningDto,
  type StaffListItemDto,
  type StaffOfferingRateUpdateDto
} from "@verseup/core";
import staffApi from "../api/staff.api";
import type { StaffFormValues } from "../types/staff.types";

function normalizeOptional(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toCreatePayload(values: StaffFormValues) {
  return staffCreateDtoSchema.parse({
    avatar: values.avatar,
    name: values.name.trim(),
    email: normalizeOptional(values.email),
    telegram: normalizeOptional(values.telegram),
    instagram: normalizeOptional(values.instagram),
    whatsapp: normalizeOptional(values.whatsapp),
    adminNote: null
  });
}

function toUpdatePayload(values: StaffFormValues) {
  return staffUpdateDtoSchema.parse({
    avatar: values.avatar,
    name: values.name.trim(),
    email: normalizeOptional(values.email),
    telegram: normalizeOptional(values.telegram),
    instagram: normalizeOptional(values.instagram),
    whatsapp: normalizeOptional(values.whatsapp)
  });
}

export async function fetchMyStaff(): Promise<StaffListItemDto[]> {
  const response = await staffApi.getMyStaff();
  return response.map((item) => staffListItemDtoSchema.parse(item));
}

export async function fetchStaffById(id: number): Promise<StaffDetailDto> {
  const response = await staffApi.getById(id);
  return staffDetailDtoSchema.parse(response);
}

export async function createStaff(values: StaffFormValues): Promise<StaffDetailDto> {
  const response = await staffApi.create(toCreatePayload(values));
  return staffDetailDtoSchema.parse(response);
}

export async function updateStaff(id: number, values: StaffFormValues): Promise<StaffDetailDto> {
  const response = await staffApi.update(id, toUpdatePayload(values));
  return staffDetailDtoSchema.parse(response);
}

export async function saveStaffNote(id: number, adminNote: string | null): Promise<StaffDetailDto> {
  const response = await staffApi.update(id, staffUpdateDtoSchema.parse({ adminNote }));
  return staffDetailDtoSchema.parse(response);
}

export async function deleteStaff(id: number): Promise<void> {
  await staffApi.remove(id);
}

export async function updateStaffOfferingRate(
  id: number,
  offeringId: number,
  update: StaffOfferingRateUpdateDto
): Promise<StaffDetailDto> {
  const response = await staffApi.updateOfferingRate(
    id,
    offeringId,
    staffOfferingRateUpdateDtoSchema.parse(update)
  );
  return staffDetailDtoSchema.parse(response);
}

export async function fetchAssignableTargets(): Promise<StaffAssignableTargetDto[]> {
  const response = await staffApi.getAssignableTargets();
  return response.map((item) => staffAssignableTargetDtoSchema.parse(item));
}

export async function assignStaffTarget(
  id: number,
  mutation: StaffAssignmentMutationDto
): Promise<StaffDetailDto> {
  const response = await staffApi.assign(id, mutation);
  return staffDetailDtoSchema.parse(response);
}

export async function unassignStaffTarget(
  id: number,
  mutation: StaffAssignmentMutationDto
): Promise<StaffDetailDto> {
  const response = await staffApi.unassign(id, mutation);
  return staffDetailDtoSchema.parse(response);
}

export async function fetchStaffEarnings(id: number): Promise<StaffEarningDto[]> {
  const response = await staffApi.getEarnings(id);
  return response.map((item) => staffEarningDtoSchema.parse(item));
}

export async function createStaffEarning(
  id: number,
  values: { amount: string; note: string | null }
): Promise<StaffEarningDto[]> {
  const payload = staffEarningCreateDtoSchema.parse({
    amount: Number(values.amount),
    note: normalizeOptional(values.note)
  });
  const response = await staffApi.createEarning(id, payload);
  return response.map((item) => staffEarningDtoSchema.parse(item));
}

export async function markStaffEarningsPaid(
  id: number,
  earningIds: number[]
): Promise<StaffEarningDto[]> {
  const response = await staffApi.markEarningsPaid(id, { earningIds });
  return response.map((item) => staffEarningDtoSchema.parse(item));
}
