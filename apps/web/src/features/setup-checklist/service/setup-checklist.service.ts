import {
  setupChecklistActionSchema,
  setupChecklistSummaryDtoSchema,
  type SetupChecklistAction,
  type SetupChecklistSummaryDto
} from "@verseup/core";
import setupChecklistApi from "../api/setup-checklist.api";

export async function fetchSetupChecklistSummary(): Promise<SetupChecklistSummaryDto> {
  const response = await setupChecklistApi.getSummary();

  return setupChecklistSummaryDtoSchema.parse(response);
}

export async function markSetupChecklistAction(
  action: SetupChecklistAction
): Promise<SetupChecklistSummaryDto> {
  const response = await setupChecklistApi.markAction({
    action: setupChecklistActionSchema.parse(action)
  });

  return setupChecklistSummaryDtoSchema.parse(response);
}
