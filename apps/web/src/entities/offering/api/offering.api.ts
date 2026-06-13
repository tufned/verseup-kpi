import type { OfferingCreateDto, OfferingDto, OfferingUpdateDto } from "@verseup/core";
import apiClient from "~/shared/lib/api-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";

const routes = API_ROUTES.offering;

const offeringApi = {
  async getMyOfferings(): Promise<OfferingDto[]> {
    return apiClient.get<OfferingDto[]>(routes.my);
  },

  async create(data: OfferingCreateDto): Promise<OfferingDto> {
    return apiClient.post<OfferingDto>(routes.root, data);
  },

  async update(offeringId: number, data: OfferingUpdateDto): Promise<OfferingDto> {
    return apiClient.patch<OfferingDto>(routes.byId(offeringId), data);
  },

  async delete(offeringId: number): Promise<void> {
    await apiClient.delete(routes.byId(offeringId));
  }
};

export default offeringApi;
