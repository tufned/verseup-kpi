import {
  offeringCreateDtoSchema,
  offeringDtoSchema,
  offeringMapper,
  offeringUpdateDtoSchema,
  type OfferingCreateDto,
  type OfferingDto,
  type OfferingUpdateDto
} from "@verseup/core";
import offeringApi from "../api/offering.api";

export async function fetchMyOfferings(): Promise<OfferingDto[]> {
  const response = await offeringApi.getMyOfferings();

  return response.map((offering) => offeringDtoSchema.parse(offering));
}

export async function createOffering(payload: OfferingCreateDto): Promise<OfferingDto> {
  const requestData = offeringCreateDtoSchema.parse(offeringMapper.toCreateDTO(payload));
  const response = await offeringApi.create(requestData);

  return offeringDtoSchema.parse(response);
}

export async function updateOffering(
  offeringId: number,
  payload: OfferingUpdateDto
): Promise<OfferingDto> {
  const requestData = offeringUpdateDtoSchema.parse(offeringMapper.toUpdateDTO(payload));
  const response = await offeringApi.update(offeringId, requestData);

  return offeringDtoSchema.parse(response);
}

export async function deleteOffering(offeringId: number): Promise<void> {
  await offeringApi.delete(offeringId);
}
