import type {
  AppointmentAvailabilityBlockDto,
  AppointmentCancelDto,
  AppointmentCreateDto,
  AppointmentDto,
  AppointmentMutationScope,
  AppointmentRescheduleDto,
  AppointmentRescheduleResultDto,
  AppointmentSeriesCreateDto,
  AppointmentSeriesCreateResultDto,
  AppointmentUndoChargeResultDto,
  AppointmentUpdateDto
} from "@verseup/core";
import apiClient from "~/shared/lib/api-client";
import { API_ROUTES } from "~/shared/config/app/api-routes.config";

const appointmentApi = {
  async list(query: {
    from?: Date;
    to?: Date;
    clientId?: number;
    groupId?: number;
  }): Promise<AppointmentDto[]> {
    return apiClient.get<AppointmentDto[]>(API_ROUTES.appointment.root, {
      params: query
    });
  },

  async listPublicByClientToken(clientToken: string): Promise<AppointmentDto[]> {
    return apiClient.get<AppointmentDto[]>(API_ROUTES.client.publicAppointments(clientToken), {
      skipAuthRetry: true
    });
  },

  async findPublicByClientToken(clientToken: string, id: number): Promise<AppointmentDto> {
    return apiClient.get<AppointmentDto>(API_ROUTES.client.publicAppointmentById(clientToken, id), {
      skipAuthRetry: true
    });
  },

  async listAvailability(query: {
    from: Date;
    to: Date;
    minDurationMinutes?: number;
    staffId?: number;
  }): Promise<AppointmentAvailabilityBlockDto[]> {
    return apiClient.get<AppointmentAvailabilityBlockDto[]>(API_ROUTES.appointment.availability, {
      params: query
    });
  },

  async listPublicAvailabilityByClientToken(
    clientToken: string,
    id: number,
    query: {
      from: Date;
      to: Date;
      minDurationMinutes?: number;
    }
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    return apiClient.get<AppointmentAvailabilityBlockDto[]>(
      API_ROUTES.client.publicAppointmentAvailability(clientToken, id),
      {
        params: query,
        skipAuthRetry: true
      }
    );
  },

  async listPublicClientOfferingAvailabilityByClientToken(
    clientToken: string,
    clientOfferingId: number,
    query: {
      from: Date;
      to: Date;
      minDurationMinutes?: number;
    }
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    return apiClient.get<AppointmentAvailabilityBlockDto[]>(
      API_ROUTES.client.publicClientOfferingAppointmentAvailability(clientToken, clientOfferingId),
      {
        params: query,
        skipAuthRetry: true
      }
    );
  },

  async findById(id: number): Promise<AppointmentDto> {
    return apiClient.get<AppointmentDto>(API_ROUTES.appointment.byId(id));
  },

  async create(data: AppointmentCreateDto): Promise<AppointmentDto> {
    return apiClient.post<AppointmentDto>(API_ROUTES.appointment.root, data);
  },

  async createSeries(data: AppointmentSeriesCreateDto): Promise<AppointmentSeriesCreateResultDto> {
    return apiClient.post<AppointmentSeriesCreateResultDto>(API_ROUTES.appointment.series, data);
  },

  async update(id: number, data: AppointmentUpdateDto): Promise<AppointmentDto> {
    return apiClient.patch<AppointmentDto>(API_ROUTES.appointment.byId(id), data);
  },

  async complete(id: number): Promise<AppointmentDto> {
    return apiClient.post<AppointmentDto>(API_ROUTES.appointment.complete(id), {});
  },

  async uncomplete(id: number): Promise<AppointmentDto> {
    return apiClient.post<AppointmentDto>(API_ROUTES.appointment.uncomplete(id), {});
  },

  async cancel(id: number, data?: AppointmentCancelDto): Promise<AppointmentDto> {
    return apiClient.post<AppointmentDto>(API_ROUTES.appointment.cancel(id), data ?? {});
  },

  async cancelPublicByClientToken(
    clientToken: string,
    id: number,
    data?: AppointmentCancelDto
  ): Promise<AppointmentDto> {
    return apiClient.post<AppointmentDto>(
      API_ROUTES.client.publicAppointmentCancel(clientToken, id),
      data ?? {},
      {
        skipAuthRetry: true
      }
    );
  },

  async reschedulePublicByClientToken(
    clientToken: string,
    id: number,
    data: AppointmentRescheduleDto
  ): Promise<AppointmentRescheduleResultDto> {
    return apiClient.post<AppointmentRescheduleResultDto>(
      API_ROUTES.client.publicAppointmentReschedule(clientToken, id),
      data,
      {
        skipAuthRetry: true
      }
    );
  },

  async createPublicByClientOfferingToken(
    clientToken: string,
    clientOfferingId: number,
    data: AppointmentRescheduleDto
  ): Promise<AppointmentDto> {
    return apiClient.post<AppointmentDto>(
      API_ROUTES.client.publicClientOfferingAppointments(clientToken, clientOfferingId),
      data,
      {
        skipAuthRetry: true
      }
    );
  },

  async uncancel(id: number): Promise<AppointmentDto> {
    return apiClient.post<AppointmentDto>(API_ROUTES.appointment.uncancel(id), {});
  },

  async reschedule(
    id: number,
    data: AppointmentRescheduleDto
  ): Promise<AppointmentRescheduleResultDto> {
    return apiClient.post<AppointmentRescheduleResultDto>(
      API_ROUTES.appointment.reschedule(id),
      data
    );
  },

  async undoCharge(id: number): Promise<AppointmentUndoChargeResultDto> {
    return apiClient.post<AppointmentUndoChargeResultDto>(
      API_ROUTES.appointment.undoCharge(id),
      {}
    );
  },

  async remove(id: number, scope?: AppointmentMutationScope): Promise<void> {
    await apiClient.delete<void>(API_ROUTES.appointment.byId(id), {
      params: scope ? { scope } : undefined
    });
  }
};

export default appointmentApi;
