import type {
  StudentVocabularyDto,
  VocabularyCardCreateDto,
  VocabularyCardDto,
  VocabularyCardUpdateDto,
  VocabularyGenerateRequestDto,
  VocabularyGenerateResultDto,
  VocabularyQuizDto,
  VocabularyProgressUpdateDto,
  VocabularySetCreateDto,
  VocabularySetUpdateDto,
  VocabularySetWithCardsDto
} from "@verseup/core";
import apiClient from "~/shared/lib/api-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";

const routes = API_ROUTES.vocabulary;
const clientRoutes = API_ROUTES.client;

const publicOptions = { skipAuthRetry: true, skipErrorToast: true } as const;

export interface VocabularyQuizParams {
  setId?: number;
  appointmentId?: number;
  limit?: number;
}

function buildQuizUrl(token: string, params: VocabularyQuizParams): string {
  const search = new URLSearchParams();
  if (params.setId !== undefined) search.set("setId", String(params.setId));
  if (params.appointmentId !== undefined) search.set("appointmentId", String(params.appointmentId));
  if (params.limit !== undefined) search.set("limit", String(params.limit));

  const query = search.toString();
  const base = clientRoutes.publicVocabularyQuiz(token);

  return query ? `${base}?${query}` : base;
}

const vocabularyApi = {
  /* ----------------------------- Tutor (sets) ---------------------------- */
  getMySets(): Promise<VocabularySetWithCardsDto[]> {
    return apiClient.get<VocabularySetWithCardsDto[]>(routes.sets);
  },

  getSetById(id: number): Promise<VocabularySetWithCardsDto> {
    return apiClient.get<VocabularySetWithCardsDto>(routes.setById(id));
  },

  createSet(data: VocabularySetCreateDto): Promise<VocabularySetWithCardsDto> {
    return apiClient.post<VocabularySetWithCardsDto>(routes.sets, data);
  },

  generate(data: VocabularyGenerateRequestDto): Promise<VocabularyGenerateResultDto> {
    return apiClient.post<VocabularyGenerateResultDto>(routes.generate, data);
  },

  updateSet(id: number, data: VocabularySetUpdateDto): Promise<VocabularySetWithCardsDto> {
    return apiClient.patch<VocabularySetWithCardsDto>(routes.setById(id), data);
  },

  async deleteSet(id: number): Promise<void> {
    await apiClient.delete(routes.setById(id));
  },

  /* ----------------------------- Tutor (cards) --------------------------- */
  addCard(setId: number, data: VocabularyCardCreateDto): Promise<VocabularyCardDto> {
    return apiClient.post<VocabularyCardDto>(routes.cards(setId), data);
  },

  updateCard(cardId: number, data: VocabularyCardUpdateDto): Promise<VocabularyCardDto> {
    return apiClient.patch<VocabularyCardDto>(routes.cardById(cardId), data);
  },

  async deleteCard(cardId: number): Promise<void> {
    await apiClient.delete(routes.cardById(cardId));
  },

  /* ----------------------------- Tutor (links) --------------------------- */
  linkAppointment(setId: number, appointmentId: number): Promise<VocabularySetWithCardsDto> {
    return apiClient.post<VocabularySetWithCardsDto>(routes.links(setId), { appointmentId });
  },

  async unlinkAppointment(setId: number, appointmentId: number): Promise<void> {
    await apiClient.delete(routes.linkById(setId, appointmentId));
  },

  /* --------------------------- Student (public) -------------------------- */
  getStudentVocabulary(token: string): Promise<StudentVocabularyDto> {
    return apiClient.get<StudentVocabularyDto>(clientRoutes.publicVocabulary(token), publicOptions);
  },

  getAppointmentVocabulary(token: string, appointmentId: number): Promise<StudentVocabularyDto> {
    return apiClient.get<StudentVocabularyDto>(
      clientRoutes.publicAppointmentVocabulary(token, appointmentId),
      publicOptions
    );
  },

  async updateProgress(token: string, data: VocabularyProgressUpdateDto): Promise<void> {
    await apiClient.post(clientRoutes.publicVocabularyProgress(token), data, publicOptions);
  },

  getQuiz(token: string, params: VocabularyQuizParams = {}): Promise<VocabularyQuizDto> {
    return apiClient.get<VocabularyQuizDto>(buildQuizUrl(token, params), publicOptions);
  }
};

export default vocabularyApi;
