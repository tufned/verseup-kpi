import { parseAppointmentSearchParam } from "~/widgets/appointment-details";

export interface ClientPageSearch {
  payment?: "confirmed";
  clientGoogle?: "linked" | "unlinked" | "wrong_account" | "failed";
  appointment?: number;
}

export function validateClientPageSearch(
  search: Record<string, unknown> | null | undefined = {}
): ClientPageSearch {
  const safeSearch = search ?? {};
  const appointment = parseAppointmentSearchParam(safeSearch);

  return {
    payment: safeSearch.payment === "confirmed" ? "confirmed" : undefined,
    clientGoogle:
      safeSearch.clientGoogle === "linked" ||
      safeSearch.clientGoogle === "unlinked" ||
      safeSearch.clientGoogle === "wrong_account" ||
      safeSearch.clientGoogle === "failed"
        ? safeSearch.clientGoogle
        : undefined,
    ...(appointment ? { appointment } : {})
  };
}
