import {
  clientOfferingAddUnitsDtoSchema,
  clientOfferingCustomizeDtoSchema,
  clientOfferingDetailsDtoSchema,
  clientOfferingMapper,
  type ClientOfferingAddUnitsDto,
  type ClientOfferingCustomizeDto,
  type ClientOfferingDetailsDto
} from "@verseup/core";
import clientOfferingApi from "../api/client-offering.api";

export async function updateClientOffering(
  clientOfferingId: number,
  payload: ClientOfferingCustomizeDto
): Promise<ClientOfferingDetailsDto> {
  const requestData = clientOfferingCustomizeDtoSchema.parse(
    clientOfferingMapper.toCustomizeDTO(payload)
  );
  const response = await clientOfferingApi.update(clientOfferingId, requestData);

  return clientOfferingDetailsDtoSchema.parse(response);
}

export async function deleteClientOffering(clientOfferingId: number): Promise<void> {
  await clientOfferingApi.remove(clientOfferingId);
}

export async function addExtraUnits(
  clientOfferingId: number,
  payload: ClientOfferingAddUnitsDto
): Promise<ClientOfferingDetailsDto> {
  const requestData = clientOfferingAddUnitsDtoSchema.parse(
    clientOfferingMapper.toAddUnitsDTO(payload)
  );
  const response = await clientOfferingApi.addExtraUnits(clientOfferingId, requestData);

  return clientOfferingDetailsDtoSchema.parse(response);
}

export const addExtraAppointments = addExtraUnits;
