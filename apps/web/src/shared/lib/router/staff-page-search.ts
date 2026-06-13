import { parseAppointmentSearchParam } from "~/widgets/appointment-details";

export interface StaffPageSearch {
  staffGoogle?: "linked" | "unlinked" | "wrong_account" | "failed";
  appointment?: number;
}

export function validateStaffPageSearch(
  search: Record<string, unknown> | null | undefined = {}
): StaffPageSearch {
  const safeSearch = search ?? {};
  const appointment = parseAppointmentSearchParam(safeSearch);

  return {
    staffGoogle:
      safeSearch.staffGoogle === "linked" ||
      safeSearch.staffGoogle === "unlinked" ||
      safeSearch.staffGoogle === "wrong_account" ||
      safeSearch.staffGoogle === "failed"
        ? safeSearch.staffGoogle
        : undefined,
    ...(appointment ? { appointment } : {})
  };
}
