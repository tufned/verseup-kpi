import { appAccessRequestDtoSchema, type AppAccessRequestDto } from "@verseup/core";
import appAccessApi from "../api/app-access.api";

export async function requestAppAccess(data: AppAccessRequestDto) {
  const requestData = appAccessRequestDtoSchema.parse(data);

  return appAccessApi.requestManualReview(requestData);
}
