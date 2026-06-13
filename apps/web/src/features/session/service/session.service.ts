import {
  authMeDtoSchema,
  authRefreshDtoSchema,
  type AuthMeDto,
  type AuthRefreshDto
} from "@verseup/core";
import sessionApi from "../api/session.api";

export async function refreshSession(): Promise<AuthRefreshDto> {
  const response = await sessionApi.refresh();

  return authRefreshDtoSchema.parse(response);
}

export async function fetchAuthMe(): Promise<AuthMeDto> {
  const response = await sessionApi.getMe();

  return authMeDtoSchema.parse(response);
}

export async function logoutSession(): Promise<void> {
  await sessionApi.logout();
}
