import { Injectable } from "@nestjs/common";
import {
  type AppointmentCancelDto,
  type AppointmentAvailabilityBlockDto,
  type AppointmentCreateDto,
  type AppointmentDto,
  type AppointmentMutationScope,
  type AppointmentRescheduleDto,
  type AppointmentRescheduleResultDto,
  type AppointmentSeriesCreateDto,
  type AppointmentSeriesCreateResultDto,
  type AppointmentUndoChargeResultDto,
  type AppointmentUpdateDto
} from "@verseup/core";
import { type AppointmentListQuery } from "./dto/appointment-list.query";
import { type AppointmentAvailabilityQuery } from "./dto/appointment-availability.query";
import { AppointmentAvailabilityService } from "./services/appointment-availability.service";
import { AppointmentCancellationService } from "./services/appointment-cancellation.service";
import { AppointmentCreationService } from "./services/appointment-creation.service";
import { AppointmentLifecycleService } from "./services/appointment-lifecycle.service";
import { AppointmentReadService } from "./services/appointment-read.service";
import { AppointmentReschedulingService } from "./services/appointment-rescheduling.service";
import { AppointmentSeriesService } from "./services/appointment-series.service";

@Injectable()
export class AppointmentService {
  constructor(
    private readonly read: AppointmentReadService,
    private readonly availability: AppointmentAvailabilityService,
    private readonly creation: AppointmentCreationService,
    private readonly lifecycle: AppointmentLifecycleService,
    private readonly cancellation: AppointmentCancellationService,
    private readonly rescheduling: AppointmentReschedulingService,
    private readonly series: AppointmentSeriesService
  ) {}

  findById(userId: number, appointmentId: number): Promise<AppointmentDto> {
    return this.read.findById(userId, appointmentId);
  }

  findForPublicClient(token: string, appointmentId: number): Promise<AppointmentDto> {
    return this.read.findForPublicClient(token, appointmentId);
  }

  list(userId: number, query: AppointmentListQuery): Promise<AppointmentDto[]> {
    return this.read.list(userId, query);
  }

  listForPublicClient(token: string): Promise<AppointmentDto[]> {
    return this.read.listForPublicClient(token);
  }

  listForPublicStaff(token: string): Promise<AppointmentDto[]> {
    return this.read.listForPublicStaff(token);
  }

  listAvailability(
    userId: number,
    query: AppointmentAvailabilityQuery
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    if (query.staffId !== undefined) {
      return this.availability.listForStaff(userId, query.staffId, query);
    }

    return this.availability.list(userId, query);
  }

  listAvailabilityForPublicClient(
    token: string,
    appointmentId: number,
    query: AppointmentAvailabilityQuery
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    return this.availability.listForPublicClient(token, appointmentId, query);
  }

  listAvailabilityForPublicClientOffering(
    token: string,
    clientOfferingId: number,
    query: AppointmentAvailabilityQuery
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    return this.availability.listForPublicClientOffering(token, clientOfferingId, query);
  }

  listAvailabilityForStaff(
    userId: number,
    staffId: number,
    query: AppointmentAvailabilityQuery,
    excludeAppointmentId?: number
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    return this.availability.listForStaff(userId, staffId, query, excludeAppointmentId);
  }

  create(userId: number, payload: AppointmentCreateDto): Promise<AppointmentDto> {
    return this.creation.create(userId, payload);
  }

  createSeries(
    userId: number,
    payload: AppointmentSeriesCreateDto
  ): Promise<AppointmentSeriesCreateResultDto> {
    return this.series.create(userId, payload);
  }

  createForPublicClient(
    token: string,
    clientOfferingId: number,
    payload: AppointmentRescheduleDto
  ): Promise<AppointmentDto> {
    return this.creation.createForPublicClient(token, clientOfferingId, payload);
  }

  update(
    userId: number,
    appointmentId: number,
    payload: AppointmentUpdateDto
  ): Promise<AppointmentDto> {
    return this.lifecycle.update(userId, appointmentId, payload);
  }

  complete(userId: number, appointmentId: number): Promise<AppointmentDto> {
    return this.lifecycle.complete(userId, appointmentId);
  }

  uncomplete(userId: number, appointmentId: number): Promise<AppointmentDto> {
    return this.lifecycle.uncomplete(userId, appointmentId);
  }

  remove(userId: number, appointmentId: number, scope?: AppointmentMutationScope): Promise<void> {
    return this.lifecycle.remove(userId, appointmentId, scope);
  }

  cancel(
    userId: number,
    appointmentId: number,
    payload: AppointmentCancelDto
  ): Promise<AppointmentDto> {
    return this.cancellation.cancel(userId, appointmentId, payload);
  }

  cancelForPublicClient(
    token: string,
    appointmentId: number,
    payload: AppointmentCancelDto = {}
  ): Promise<AppointmentDto> {
    return this.cancellation.cancelForPublicClient(token, appointmentId, payload);
  }

  uncancel(userId: number, appointmentId: number): Promise<AppointmentDto> {
    return this.cancellation.uncancel(userId, appointmentId);
  }

  undoCharge(userId: number, appointmentId: number): Promise<AppointmentUndoChargeResultDto> {
    return this.cancellation.undoCharge(userId, appointmentId);
  }

  reschedule(
    userId: number,
    appointmentId: number,
    payload: AppointmentRescheduleDto
  ): Promise<AppointmentRescheduleResultDto> {
    return this.rescheduling.reschedule(userId, appointmentId, payload);
  }

  rescheduleForPublicClient(
    token: string,
    appointmentId: number,
    payload: AppointmentRescheduleDto
  ): Promise<AppointmentRescheduleResultDto> {
    return this.rescheduling.rescheduleForPublicClient(token, appointmentId, payload);
  }
}
