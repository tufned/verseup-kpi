export const APPOINTMENT_SEARCH_PARAM = "appointment";

export interface AppointmentSearchParam {
  appointment?: number;
}

export function parseAppointmentSearchParam(
  search: Record<string, unknown> | null | undefined
): number | undefined {
  const value = search?.[APPOINTMENT_SEARCH_PARAM];

  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return undefined;
}
