import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import {
  AppointmentType,
  appointmentCreateDtoSchema,
  appointmentRescheduleDtoSchema,
  type AppointmentCreateDto,
  type AppointmentDto,
  type AppointmentRescheduleDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import {
  appointmentDetailsInclude,
  appointmentMapperExtend
} from "../../../common/mappers/appointment.mapper";
import { PrismaService } from "../../../prisma/prisma.service";
import { APPOINTMENT_ERRORS } from "../constants/appointment-errors.constants";
import { AppointmentRepository } from "../repositories/appointment.repository";
import { AppointmentAvailabilityService } from "./appointment-availability.service";
import { AppointmentNotificationService } from "./appointment-notification.service";

type AppointmentSource = {
  offeringId: number;
  groupId: number | null;
  staffId: number | null;
  participantClientOfferingIds: number[];
};

@Injectable()
export class AppointmentCreationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: AppointmentRepository,
    private readonly availabilityService: AppointmentAvailabilityService,
    private readonly notificationService: AppointmentNotificationService
  ) {}

  async create(userId: number, payload: AppointmentCreateDto): Promise<AppointmentDto> {
    const parsedPayload = appointmentCreateDtoSchema.parse(payload);

    return this.prisma.$transaction(async (tx) => {
      const source = await this.resolveSource(tx, userId, parsedPayload);

      const hasOverlap = await this.repo.hasOverlappingActiveAppointment(
        userId,
        {
          startsAt: parsedPayload.startsAt,
          endsAt: parsedPayload.endsAt,
          staffId: source.staffId
        },
        tx
      );

      if (hasOverlap) {
        throw new ConflictException(APPOINTMENT_ERRORS.OverlappingAppointment);
      }

      const appointment = await tx.appointment.create({
        data: {
          userId,
          groupId: source.groupId,
          offeringId: source.offeringId,
          staffId: source.staffId,
          type: parsedPayload.type,
          startsAt: parsedPayload.startsAt,
          endsAt: parsedPayload.endsAt,
          topic: parsedPayload.topic,
          note: parsedPayload.note,
          publicNote: parsedPayload.publicNote,
          participants: {
            create: source.participantClientOfferingIds.map((clientOfferingId) => ({
              clientOfferingId
            }))
          }
        },
        include: appointmentDetailsInclude
      });

      return appointmentMapperExtend.toDTO(appointment);
    });
  }

  async createForPublicClient(
    token: string,
    clientOfferingId: number,
    payload: AppointmentRescheduleDto
  ): Promise<AppointmentDto> {
    const parsedPayload = appointmentRescheduleDtoSchema.parse(payload);

    return this.prisma.$transaction(async (tx) => {
      const context = await this.availabilityService.requirePublicIndividualClientOfferingContext(
        tx,
        token,
        clientOfferingId
      );
      const startsAt = parsedPayload.startsAt;
      const endsAt = new Date(startsAt.getTime() + context.durationMinutes * 60_000);

      await this.availabilityService.assertRangeAvailable(
        tx,
        context.userId,
        {
          startsAt,
          endsAt
        },
        undefined,
        { enforceClientNotice: true, staffId: context.staffId }
      );

      const appointment = await tx.appointment.create({
        data: {
          userId: context.userId,
          groupId: null,
          offeringId: context.offeringId,
          staffId: context.staffId,
          type: AppointmentType.Individual,
          startsAt,
          endsAt,
          topic: "",
          note: null,
          publicNote: null,
          participants: {
            create: {
              clientOfferingId: context.clientOfferingId
            }
          }
        },
        include: appointmentDetailsInclude
      });

      await this.notificationService.notifyTutorAboutClientScheduling(
        tx,
        appointment,
        context.clientId
      );

      return appointmentMapperExtend.toDTO(appointment);
    });
  }

  private async resolveSource(
    tx: Prisma.TransactionClient,
    userId: number,
    payload: AppointmentCreateDto
  ): Promise<AppointmentSource> {
    if (payload.type === AppointmentType.Individual) {
      if (payload.clientOfferingId === undefined) {
        throw new BadRequestException(APPOINTMENT_ERRORS.ClientServiceRequired);
      }

      const clientOffering = await this.repo.requireActiveIndividualClientOffering(
        userId,
        payload.clientOfferingId,
        tx
      );

      return {
        offeringId: clientOffering.offeringId,
        groupId: null,
        staffId: clientOffering.staffId,
        participantClientOfferingIds: [clientOffering.id]
      };
    }

    if (payload.groupId === undefined) {
      throw new BadRequestException(APPOINTMENT_ERRORS.GroupRequired);
    }

    const groupSource = await this.repo.requireGroupAppointmentSource(userId, payload.groupId, tx);

    return {
      offeringId: groupSource.offeringId,
      groupId: groupSource.groupId,
      staffId: groupSource.staffId,
      participantClientOfferingIds: groupSource.participantClientOfferingIds
    };
  }
}
