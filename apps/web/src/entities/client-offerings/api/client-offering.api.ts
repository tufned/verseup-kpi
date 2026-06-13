import type {
  ClientOfferingAddUnitsDto,
  ClientOfferingCustomizeDto,
  ClientOfferingDetailsDto
} from "@verseup/core";
import apiClient from "~/shared/lib/api-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";

const clientOfferingApi = {
  async update(id: number, data: ClientOfferingCustomizeDto): Promise<ClientOfferingDetailsDto> {
    return apiClient.patch<ClientOfferingDetailsDto>(API_ROUTES.clientOffering.byId(id), data);
  },

  async remove(id: number): Promise<void> {
    return apiClient.delete<void>(API_ROUTES.clientOffering.byId(id));
  },

  async addExtraUnits(
    id: number,
    data: ClientOfferingAddUnitsDto
  ): Promise<ClientOfferingDetailsDto> {
    return apiClient.post<ClientOfferingDetailsDto>(API_ROUTES.clientOffering.extraUnits(id), data);
  }
};

export default clientOfferingApi;
