import {
  offeringDtoSchema,
  publicUserDtoSchema,
  testimonialCreateDtoSchema,
  testimonialDtoSchema,
  testimonialUpdateDtoSchema,
  userMapper,
  userDtoSchema,
  userUpdateDtoSchema,
  type TestimonialCreateDto,
  type TestimonialDto,
  type TestimonialUpdateDto,
  type UserDto,
  type UserUpdateDto
} from "@verseup/core";
import {
  createPublicProfileFormValues,
  normalizeOptionalString,
  normalizePublicSlug
} from "../utils/user.utils";
import type { PublicProfileResponse } from "../types/user.types";
import type { PublicProfileFormValues } from "../types/user.types";
import userApi from "../api/user.api";

export async function fetchMyProfile(): Promise<UserDto> {
  const response = await userApi.getMyProfile();

  return userDtoSchema.parse(response);
}

export function getPublicProfileFormValues(profile: UserDto): PublicProfileFormValues {
  return createPublicProfileFormValues(profile);
}

export async function updateMyProfile(payload: UserUpdateDto): Promise<UserDto> {
  const requestData = userUpdateDtoSchema.parse(userMapper.toUpdateDTO(payload));
  const response = await userApi.updateMyProfile(requestData);

  return userDtoSchema.parse(response);
}

export async function completeOnboarding(): Promise<UserDto> {
  const response = await userApi.completeOnboarding();

  return userDtoSchema.parse(response);
}

export async function saveMyProfile(values: PublicProfileFormValues): Promise<UserDto> {
  return updateMyProfile({
    displayName: values.displayName.trim(),
    bio: normalizeOptionalString(values.bio),
    publicSlug: normalizePublicSlug(values.publicSlug),
    telegram: normalizeOptionalString(values.telegram),
    instagram: normalizeOptionalString(values.instagram),
    whatsapp: normalizeOptionalString(values.whatsapp),
    threads: normalizeOptionalString(values.threads),
    tiktok: normalizeOptionalString(values.tiktok),
    avatarUrl: values.avatarUrl
  });
}

export async function fetchPublicProfile(publicSlug: string): Promise<PublicProfileResponse> {
  const response = await userApi.getPublicProfile(publicSlug);

  return {
    user: publicUserDtoSchema.parse(response.user),
    offerings: response.offerings.map((offering) => offeringDtoSchema.parse(offering)),
    testimonials: response.testimonials.map((testimonial) =>
      testimonialDtoSchema.parse(testimonial)
    )
  };
}

export async function fetchMyTestimonials(): Promise<TestimonialDto[]> {
  const response = await userApi.getMyTestimonials();

  return response.map((testimonial) => testimonialDtoSchema.parse(testimonial));
}

export async function createMyTestimonial(payload: TestimonialCreateDto): Promise<TestimonialDto> {
  const data = testimonialCreateDtoSchema.parse(payload);
  const response = await userApi.createMyTestimonial(data);

  return testimonialDtoSchema.parse(response);
}

export async function updateMyTestimonial(
  testimonialId: number,
  payload: TestimonialUpdateDto
): Promise<TestimonialDto> {
  const data = testimonialUpdateDtoSchema.parse(payload);
  const response = await userApi.updateMyTestimonial(testimonialId, data);

  return testimonialDtoSchema.parse(response);
}

export async function deleteMyTestimonial(testimonialId: number): Promise<void> {
  await userApi.deleteMyTestimonial(testimonialId);
}
