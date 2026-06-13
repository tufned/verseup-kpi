import type {
  ClientBalanceHistoryItemDto,
  ClientCreateDto,
  ClientDetailDto,
  ClientDto,
  PublicOfferingClientRequestDto,
  PublicOfferingClientRequestResultDto,
  ClientUpdateDto,
  PublicClientAccessCodeDto,
  PublicClientAccessDto,
  PublicClientCheckoutDto,
  PublicClientDto,
  PublicClientUpdateDto
} from "@verseup/core";
import apiClient from "~/shared/lib/api-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";

const routes = API_ROUTES.client;

const clientApi = {
  async getMyClients(): Promise<ClientDto[]> {
    return apiClient.get<ClientDto[]>(routes.root);
  },

  async getArchivedClients(): Promise<ClientDto[]> {
    return apiClient.get<ClientDto[]>(routes.archived);
  },

  async getById(id: number): Promise<ClientDetailDto> {
    return apiClient.get<ClientDetailDto>(routes.byId(id));
  },

  async getBalanceTransactions(id: number): Promise<ClientBalanceHistoryItemDto[]> {
    return apiClient.get<ClientBalanceHistoryItemDto[]>(routes.balanceTransactions(id));
  },

  async getPublicBalanceTransactions(token: string): Promise<ClientBalanceHistoryItemDto[]> {
    return apiClient.get<ClientBalanceHistoryItemDto[]>(routes.publicBalanceTransactions(token), {
      skipAuthRetry: true
    });
  },

  async getPublicByToken(token: string): Promise<PublicClientDto> {
    return apiClient.get<PublicClientDto>(routes.publicByToken(token), {
      skipAuthRetry: true,
      skipErrorToast: true
    });
  },

  async getPublicAccess(token: string): Promise<PublicClientAccessDto> {
    return apiClient.get<PublicClientAccessDto>(routes.publicAccess(token), {
      skipAuthRetry: true,
      skipErrorToast: true
    });
  },

  async createPublicProfileOfferingRequest(
    publicSlug: string,
    offeringId: number,
    data: PublicOfferingClientRequestDto
  ): Promise<PublicOfferingClientRequestResultDto> {
    return apiClient.post<PublicOfferingClientRequestResultDto>(
      routes.publicProfileOfferingRequest(publicSlug, offeringId),
      data,
      {
        skipAuth: true,
        skipAuthRetry: true
      }
    );
  },

  async createPublicProfileRequest(
    publicSlug: string,
    data: PublicOfferingClientRequestDto
  ): Promise<PublicOfferingClientRequestResultDto> {
    return apiClient.post<PublicOfferingClientRequestResultDto>(
      routes.publicProfileRequest(publicSlug),
      data,
      {
        skipAuth: true,
        skipAuthRetry: true
      }
    );
  },

  async verifyPublicAccess(
    token: string,
    data: PublicClientAccessCodeDto
  ): Promise<PublicClientDto> {
    return apiClient.post<PublicClientDto>(routes.publicAccess(token), data, {
      skipAuthRetry: true,
      skipErrorToast: true
    });
  },

  async getPublicCheckout(token: string): Promise<PublicClientCheckoutDto> {
    return apiClient.get<PublicClientCheckoutDto>(routes.publicCheckout(token), {
      skipAuth: true,
      skipAuthRetry: true,
      skipErrorToast: true
    });
  },

  async updatePublicByToken(token: string, data: PublicClientUpdateDto): Promise<PublicClientDto> {
    return apiClient.patch<PublicClientDto>(routes.publicByToken(token), data, {
      skipAuthRetry: true
    });
  },

  async unlinkPublicGoogle(token: string): Promise<PublicClientDto> {
    return apiClient.post<PublicClientDto>(routes.publicUnlinkGoogle(token), undefined, {
      skipAuthRetry: true
    });
  },

  async create(data: ClientCreateDto): Promise<ClientDto> {
    return apiClient.post<ClientDto>(routes.root, data);
  },

  async update(id: number, data: ClientUpdateDto): Promise<ClientDto> {
    return apiClient.patch<ClientDto>(routes.byId(id), data);
  },

  async unlinkGoogle(id: number): Promise<ClientDto> {
    return apiClient.post<ClientDto>(routes.unlinkGoogle(id));
  },

  async archive(id: number): Promise<ClientDto> {
    return apiClient.post<ClientDto>(routes.archive(id));
  },

  async restore(id: number): Promise<ClientDto> {
    return apiClient.post<ClientDto>(routes.restore(id));
  },

  async remove(id: number): Promise<void> {
    return apiClient.delete<void>(routes.byId(id));
  }
};

export default clientApi;
