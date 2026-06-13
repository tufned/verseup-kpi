import { type AuthMeDto, type AuthRefreshDto } from "@verseup/core";
import { authHttpClient } from "~/shared/lib/http-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";

const routes = API_ROUTES.auth;

const sessionApi = {
  async refresh(): Promise<AuthRefreshDto> {
    const response = await authHttpClient.post<AuthRefreshDto>(routes.refresh);

    return response.data;
  },

  async getMe(): Promise<AuthMeDto> {
    const response = await authHttpClient.get<AuthMeDto>(routes.me);

    return response.data;
  },

  async logout(): Promise<void> {
    await authHttpClient.post(routes.logout);
  }
};

export default sessionApi;
