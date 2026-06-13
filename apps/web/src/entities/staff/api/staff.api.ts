import type {
  StaffAssignableTargetDto,
  StaffAssignmentMutationDto,
  StaffCreateDto,
  StaffDetailDto,
  StaffEarningCreateDto,
  StaffEarningDto,
  StaffEarningsMarkPaidDto,
  StaffListItemDto,
  StaffOfferingRateUpdateDto,
  StaffUpdateDto
} from "@verseup/core";
import apiClient from "~/shared/lib/api-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";

const routes = API_ROUTES.staff;

const staffApi = {
  async getMyStaff(): Promise<StaffListItemDto[]> {
    return apiClient.get<StaffListItemDto[]>(routes.root);
  },

  async getById(id: number): Promise<StaffDetailDto> {
    return apiClient.get<StaffDetailDto>(routes.byId(id));
  },

  async create(data: StaffCreateDto): Promise<StaffDetailDto> {
    return apiClient.post<StaffDetailDto>(routes.root, data);
  },

  async update(id: number, data: StaffUpdateDto): Promise<StaffDetailDto> {
    return apiClient.patch<StaffDetailDto>(routes.byId(id), data);
  },

  async remove(id: number): Promise<void> {
    return apiClient.delete<void>(routes.byId(id));
  },

  async getAssignableTargets(): Promise<StaffAssignableTargetDto[]> {
    return apiClient.get<StaffAssignableTargetDto[]>(routes.assignable);
  },

  async assign(id: number, data: StaffAssignmentMutationDto): Promise<StaffDetailDto> {
    return apiClient.post<StaffDetailDto>(routes.assignments(id), data);
  },

  async unassign(id: number, data: StaffAssignmentMutationDto): Promise<StaffDetailDto> {
    return apiClient.delete<StaffDetailDto>(routes.assignments(id), { data });
  },

  async getEarnings(id: number): Promise<StaffEarningDto[]> {
    return apiClient.get<StaffEarningDto[]>(routes.earnings(id));
  },

  async createEarning(id: number, data: StaffEarningCreateDto): Promise<StaffEarningDto[]> {
    return apiClient.post<StaffEarningDto[]>(routes.earnings(id), data);
  },

  async markEarningsPaid(id: number, data: StaffEarningsMarkPaidDto): Promise<StaffEarningDto[]> {
    return apiClient.post<StaffEarningDto[]>(routes.markEarningsPaid(id), data);
  },

  async updateOfferingRate(
    id: number,
    offeringId: number,
    data: StaffOfferingRateUpdateDto
  ): Promise<StaffDetailDto> {
    return apiClient.put<StaffDetailDto>(routes.offeringRate(id, offeringId), data);
  }
};

export default staffApi;
