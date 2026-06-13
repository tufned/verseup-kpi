import {
  clientBalanceHistoryItemDtoSchema,
  clientDetailDtoSchema,
  clientCreateDtoSchema,
  clientDtoSchema,
  clientMapper,
  clientUpdateDtoSchema,
  publicClientAccessCodeDtoSchema,
  publicClientAccessDtoSchema,
  publicClientCheckoutDtoSchema,
  publicClientDtoSchema,
  publicOfferingClientRequestDtoSchema,
  publicOfferingClientRequestResultDtoSchema,
  publicClientUpdateDtoSchema,
  type ClientBalanceHistoryItemDto,
  type ClientDetailDto,
  type ClientCreateDto,
  type ClientDto,
  type ClientGroupWithMembersDto,
  type ClientUpdateDto,
  type PublicClientAccessCodeDto,
  type PublicClientAccessDto,
  type PublicClientCheckoutDto,
  type PublicClientDto,
  type PublicOfferingClientRequestDto,
  type PublicOfferingClientRequestResultDto,
  type PublicClientUpdateDto
} from "@verseup/core";
import clientApi from "../api/client.api";
import clientFormMapper from "../mappers/client-form.mapper";
import type { ClientFormValues, ClientGroupSelection } from "../types/client.types";
import { syncClientGroupSelections } from "./client-groups.sync";

export type SavedClientAction = "created" | "updated";

export interface SavedClientResult {
  client: ClientDto;
  action: SavedClientAction;
}

interface SaveClientFromFormOptions {
  groupSelections?: ClientGroupSelection[];
  groups?: ClientGroupWithMembersDto[];
}

export async function fetchMyClients(): Promise<ClientDto[]> {
  const response = await clientApi.getMyClients();
  return response.map((client) => clientDtoSchema.parse(client));
}

export async function fetchArchivedClients(): Promise<ClientDto[]> {
  const response = await clientApi.getArchivedClients();
  return response.map((client) => clientDtoSchema.parse(client));
}

export async function fetchClientById(id: number): Promise<ClientDetailDto> {
  const response = await clientApi.getById(id);
  return clientDetailDtoSchema.parse(response);
}

export async function fetchClientBalanceHistory(
  id: number
): Promise<ClientBalanceHistoryItemDto[]> {
  const response = await clientApi.getBalanceTransactions(id);
  return response.map((item) => clientBalanceHistoryItemDtoSchema.parse(item));
}

export async function fetchPublicClientBalanceHistory(
  token: string
): Promise<ClientBalanceHistoryItemDto[]> {
  const response = await clientApi.getPublicBalanceTransactions(token);
  return response.map((item) => clientBalanceHistoryItemDtoSchema.parse(item));
}

export async function fetchPublicClient(token: string): Promise<PublicClientDto> {
  const response = await clientApi.getPublicByToken(token);
  return publicClientDtoSchema.parse(response);
}

export async function fetchPublicClientAccess(token: string): Promise<PublicClientAccessDto> {
  const response = await clientApi.getPublicAccess(token);
  return publicClientAccessDtoSchema.parse(response);
}

export async function createPublicProfileOfferingRequest(
  publicSlug: string,
  offeringId: number,
  payload: PublicOfferingClientRequestDto
): Promise<PublicOfferingClientRequestResultDto> {
  const requestData = publicOfferingClientRequestDtoSchema.parse(payload);
  const response = await clientApi.createPublicProfileOfferingRequest(
    publicSlug,
    offeringId,
    requestData
  );

  return publicOfferingClientRequestResultDtoSchema.parse(response);
}

export async function createPublicProfileRequest(
  publicSlug: string,
  payload: PublicOfferingClientRequestDto
): Promise<PublicOfferingClientRequestResultDto> {
  const requestData = publicOfferingClientRequestDtoSchema.parse(payload);
  const response = await clientApi.createPublicProfileRequest(publicSlug, requestData);

  return publicOfferingClientRequestResultDtoSchema.parse(response);
}

export async function verifyPublicClientAccess(
  token: string,
  payload: PublicClientAccessCodeDto
): Promise<PublicClientDto> {
  const requestData = publicClientAccessCodeDtoSchema.parse(payload);
  const response = await clientApi.verifyPublicAccess(token, requestData);

  return publicClientDtoSchema.parse(response);
}

export async function fetchPublicClientCheckout(token: string): Promise<PublicClientCheckoutDto> {
  const response = await clientApi.getPublicCheckout(token);
  return publicClientCheckoutDtoSchema.parse(response);
}

export async function updatePublicClientByToken(
  token: string,
  payload: PublicClientUpdateDto
): Promise<PublicClientDto> {
  const requestData = publicClientUpdateDtoSchema.parse(clientMapper.toPublicUpdateDTO(payload));
  const response = await clientApi.updatePublicByToken(token, requestData);

  return publicClientDtoSchema.parse(response);
}

export async function unlinkPublicClientGoogleIdentity(token: string): Promise<PublicClientDto> {
  const response = await clientApi.unlinkPublicGoogle(token);
  return publicClientDtoSchema.parse(response);
}

export async function unlinkClientGoogleIdentity(id: number): Promise<ClientDto> {
  const response = await clientApi.unlinkGoogle(id);
  return clientDtoSchema.parse(response);
}

export async function createClient(payload: ClientCreateDto): Promise<ClientDto> {
  const requestData = clientCreateDtoSchema.parse(clientMapper.toCreateDTO(payload));
  const response = await clientApi.create(requestData);
  return clientDtoSchema.parse(response);
}

export async function updateClient(id: number, payload: ClientUpdateDto): Promise<ClientDto> {
  const requestData = clientUpdateDtoSchema.parse(clientMapper.toUpdateDTO(payload));
  const response = await clientApi.update(id, requestData);
  return clientDtoSchema.parse(response);
}

export async function archiveClient(id: number): Promise<ClientDto> {
  const response = await clientApi.archive(id);
  return clientDtoSchema.parse(response);
}

export async function restoreClient(id: number): Promise<ClientDto> {
  const response = await clientApi.restore(id);
  return clientDtoSchema.parse(response);
}

export async function deleteClient(id: number): Promise<void> {
  await clientApi.remove(id);
}

export async function saveClientFromForm(
  values: ClientFormValues,
  existing: ClientDto | null,
  options?: SaveClientFromFormOptions
): Promise<SavedClientResult> {
  const saved = existing
    ? await updateClient(existing.id, clientFormMapper.toUpdateDto(values))
    : await createClient(clientFormMapper.toCreateDto(values));

  if (options?.groupSelections && options.groups) {
    await syncClientGroupSelections(saved.id, options.groups, options.groupSelections);
  }

  return { client: saved, action: existing ? "updated" : "created" };
}
