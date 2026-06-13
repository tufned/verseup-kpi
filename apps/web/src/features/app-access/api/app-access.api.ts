import type { AppAccessRequestDto, UserDto } from "@verseup/core";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";
import apiClient from "~/shared/lib/api-client";

const appAccessApi = {
  async requestManualReview(data: AppAccessRequestDto): Promise<UserDto> {
    return apiClient.post<UserDto>(API_ROUTES.appAccess.request, data);
  }
};

export default appAccessApi;
