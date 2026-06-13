import type { SetupChecklistMarkDto, SetupChecklistSummaryDto } from "@verseup/core";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";
import apiClient from "~/shared/lib/api-client";

const routes = API_ROUTES.user;

const setupChecklistApi = {
  async getSummary(): Promise<SetupChecklistSummaryDto> {
    return apiClient.get<SetupChecklistSummaryDto>(routes.setupChecklist, {
      skipErrorToast: true
    });
  },

  async markAction(data: SetupChecklistMarkDto): Promise<SetupChecklistSummaryDto> {
    return apiClient.patch<SetupChecklistSummaryDto>(routes.setupChecklist, data, {
      skipErrorToast: true
    });
  }
};

export default setupChecklistApi;
