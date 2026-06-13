import {
  StaffCompensationMode,
  type StaffOfferingRateDto,
  type StaffOfferingRateUpdateDto
} from "@verseup/core";

export interface StaffCompensationDraft {
  mode: StaffCompensationMode;
  value: string;
}

export function createCompensationDrafts(
  compensations: StaffOfferingRateDto[]
): Record<number, StaffCompensationDraft> {
  return Object.fromEntries(
    compensations.map((compensation) => [
      compensation.offeringId,
      { mode: compensation.mode, value: String(compensation.value) }
    ])
  );
}

export function buildStaffRateUpdate(
  draft: StaffCompensationDraft
): StaffOfferingRateUpdateDto | null {
  const numeric = Number(draft.value);
  if (draft.value.trim().length === 0 || Number.isNaN(numeric) || numeric < 0) {
    return null;
  }

  if (draft.mode === StaffCompensationMode.Percent) {
    return numeric > 100 ? null : { mode: StaffCompensationMode.Percent, value: numeric };
  }

  return { mode: StaffCompensationMode.Fixed, value: numeric };
}
