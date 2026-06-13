export const SETUP_CHECKLIST_REFRESH_EVENT = "verseup:setup-checklist:refresh";
export const SETUP_CHECKLIST_OPEN_CREATE_CLIENT_EVENT =
  "verseup:setup-checklist:open-create-client";
export const SETUP_CHECKLIST_OPEN_CREATE_GROUP_EVENT = "verseup:setup-checklist:open-create-group";
export const SETUP_CHECKLIST_OPEN_CREATE_APPOINTMENT_EVENT =
  "verseup:setup-checklist:open-create-appointment";

export interface SetupChecklistOpenCreateGroupDetail {
  offeringId?: number | null;
}

export function requestSetupChecklistRefresh(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(SETUP_CHECKLIST_REFRESH_EVENT));
}

export function openSetupChecklistCreateClient(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(SETUP_CHECKLIST_OPEN_CREATE_CLIENT_EVENT));
}

export function openSetupChecklistCreateGroup(detail?: SetupChecklistOpenCreateGroupDetail): void {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<SetupChecklistOpenCreateGroupDetail>(SETUP_CHECKLIST_OPEN_CREATE_GROUP_EVENT, {
      detail
    })
  );
}

export function openSetupChecklistCreateAppointment(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(SETUP_CHECKLIST_OPEN_CREATE_APPOINTMENT_EVENT));
}
