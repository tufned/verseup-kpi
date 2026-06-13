import type {
  TestimonialCreateDto,
  TestimonialDto,
  TestimonialUpdateDto,
  UserDto,
  UserUpdateDto
} from "@verseup/core";
import apiClient from "~/shared/lib/api-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";
import type { PublicProfileResponse } from "../types/user.types";

const routes = API_ROUTES.user;

const userApi = {
  async getMyProfile(): Promise<UserDto> {
    return apiClient.get<UserDto>(routes.myProfile);
  },

  async updateMyProfile(data: UserUpdateDto): Promise<UserDto> {
    return apiClient.patch<UserDto>(routes.myProfile, data);
  },

  async completeOnboarding(): Promise<UserDto> {
    return apiClient.patch<UserDto>(routes.completeOnboarding);
  },

  async getMyTestimonials(): Promise<TestimonialDto[]> {
    return apiClient.get<TestimonialDto[]>(routes.myTestimonials);
  },

  async createMyTestimonial(data: TestimonialCreateDto): Promise<TestimonialDto> {
    return apiClient.post<TestimonialDto>(routes.myTestimonials, data);
  },

  async updateMyTestimonial(
    testimonialId: number,
    data: TestimonialUpdateDto
  ): Promise<TestimonialDto> {
    return apiClient.patch<TestimonialDto>(routes.testimonialById(testimonialId), data);
  },

  async deleteMyTestimonial(testimonialId: number): Promise<void> {
    await apiClient.delete(routes.testimonialById(testimonialId));
  },

  async getPublicProfile(publicSlug: string): Promise<PublicProfileResponse> {
    return apiClient.get<PublicProfileResponse>(routes.publicProfile(publicSlug), {
      skipAuth: true,
      skipAuthRetry: true,
      skipErrorToast: true
    });
  }
};

export default userApi;
