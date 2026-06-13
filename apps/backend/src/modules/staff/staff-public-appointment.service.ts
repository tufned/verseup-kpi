import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import {
  OfferingType,
  type AppointmentAvailabilityBlockDto,
  type AppointmentCancelDto,
  type AppointmentCreateDto,
  type AppointmentDto,
  type AppointmentMutationScope,
  type AppointmentRescheduleDto,
  type AppointmentRescheduleResultDto,
  type AppointmentSeriesCreateDto,
  type AppointmentSeriesCreateResultDto,
  type AppointmentUndoChargeResultDto,
  type AppointmentUpdateDto,
  type ClientDto,
  type ClientGroupWithMembersDto,
  type ClientOfferingDetailsDto,
  type OfferingDto
} from "@verseup/core";
import { PrismaService } from "../../prisma/prisma.service";
import { resolvePublicTokenLookup } from "../../common/utils/generate-public-token";
import offeringMapperExtend from "../../common/mappers/offering.mapper";
import clientMapperExtend, {
  clientOfferingDetailsInclude,
  clientWithOfferingsInclude,
  toClientOfferingDetailsDTO
} from "../../common/mappers/client.mapper";
import clientGroupMapperExtend, {
  clientGroupWithMembersInclude
} from "../../common/mappers/client-group.mapper";
import {
  appointmentAvailabilityQuerySchema,
  type AppointmentAvailabilityQuery
} from "../appointment/dto/appointment-availability.query";
import { AppointmentService } from "../appointment/appointment.service";

export interface StaffAppointmentCreateContext {
  offerings: OfferingDto[];
  clients: ClientDto[];
  groups: ClientGroupWithMembersDto[];
}

interface StaffScope {
  id: number;
  userId: number;
}

@Injectable()
export class StaffPublicAppointmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly appointmentService: AppointmentService
  ) {}

  private async resolveStaff(token: string): Promise<StaffScope> {
    const lookupTokens = [...new Set([resolvePublicTokenLookup(token), token])];
    const staff = await this.prisma.staff.findFirst({
      where: { publicToken: { in: lookupTokens } },
      select: { id: true, userId: true }
    });

    if (!staff) {
      throw new NotFoundException("Staff not found");
    }

    return staff;
  }

  // Ensures the appointment belongs to this staff member (and the owning account),
  // so a staff token can only act on its own appointments.
  private async assertStaffAppointment(staff: StaffScope, appointmentId: number): Promise<void> {
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, userId: staff.userId, staffId: staff.id },
      select: { id: true }
    });

    if (!appointment) {
      throw new NotFoundException("Appointment not found");
    }
  }

  private async assertCreateSubject(staff: StaffScope, dto: AppointmentCreateDto): Promise<void> {
    if (dto.clientOfferingId !== undefined) {
      const clientOffering = await this.prisma.clientOffering.findFirst({
        where: {
          id: dto.clientOfferingId,
          staffId: staff.id,
          client: { userId: staff.userId, archivedAt: null }
        },
        select: { id: true }
      });

      if (!clientOffering) {
        throw new ForbiddenException("This client is not assigned to you");
      }
    }

    if (dto.groupId !== undefined) {
      const group = await this.prisma.clientGroup.findFirst({
        where: { id: dto.groupId, staffId: staff.id, userId: staff.userId },
        select: { id: true }
      });

      if (!group) {
        throw new ForbiddenException("This group is not assigned to you");
      }
    }
  }

  async findById(token: string, appointmentId: number): Promise<AppointmentDto> {
    const staff = await this.resolveStaff(token);
    await this.assertStaffAppointment(staff, appointmentId);

    return this.appointmentService.findById(staff.userId, appointmentId);
  }

  async create(token: string, dto: AppointmentCreateDto): Promise<AppointmentDto> {
    const staff = await this.resolveStaff(token);
    await this.assertCreateSubject(staff, dto);

    return this.appointmentService.create(staff.userId, dto);
  }

  async createSeries(
    token: string,
    dto: AppointmentSeriesCreateDto
  ): Promise<AppointmentSeriesCreateResultDto> {
    const staff = await this.resolveStaff(token);
    await this.assertCreateSubject(staff, dto);

    return this.appointmentService.createSeries(staff.userId, dto);
  }

  async update(
    token: string,
    appointmentId: number,
    dto: AppointmentUpdateDto
  ): Promise<AppointmentDto> {
    const staff = await this.resolveStaff(token);
    await this.assertStaffAppointment(staff, appointmentId);

    return this.appointmentService.update(staff.userId, appointmentId, dto);
  }

  async complete(token: string, appointmentId: number): Promise<AppointmentDto> {
    const staff = await this.resolveStaff(token);
    await this.assertStaffAppointment(staff, appointmentId);

    return this.appointmentService.complete(staff.userId, appointmentId);
  }

  async uncomplete(token: string, appointmentId: number): Promise<AppointmentDto> {
    const staff = await this.resolveStaff(token);
    await this.assertStaffAppointment(staff, appointmentId);

    return this.appointmentService.uncomplete(staff.userId, appointmentId);
  }

  async cancel(
    token: string,
    appointmentId: number,
    dto: AppointmentCancelDto
  ): Promise<AppointmentDto> {
    const staff = await this.resolveStaff(token);
    await this.assertStaffAppointment(staff, appointmentId);

    return this.appointmentService.cancel(staff.userId, appointmentId, dto);
  }

  async uncancel(token: string, appointmentId: number): Promise<AppointmentDto> {
    const staff = await this.resolveStaff(token);
    await this.assertStaffAppointment(staff, appointmentId);

    return this.appointmentService.uncancel(staff.userId, appointmentId);
  }

  async reschedule(
    token: string,
    appointmentId: number,
    dto: AppointmentRescheduleDto
  ): Promise<AppointmentRescheduleResultDto> {
    const staff = await this.resolveStaff(token);
    await this.assertStaffAppointment(staff, appointmentId);

    return this.appointmentService.reschedule(staff.userId, appointmentId, dto);
  }

  async undoCharge(token: string, appointmentId: number): Promise<AppointmentUndoChargeResultDto> {
    const staff = await this.resolveStaff(token);
    await this.assertStaffAppointment(staff, appointmentId);

    return this.appointmentService.undoCharge(staff.userId, appointmentId);
  }

  async remove(
    token: string,
    appointmentId: number,
    scope?: AppointmentMutationScope
  ): Promise<void> {
    const staff = await this.resolveStaff(token);
    await this.assertStaffAppointment(staff, appointmentId);

    return this.appointmentService.remove(staff.userId, appointmentId, scope);
  }

  async listRescheduleAvailability(
    token: string,
    appointmentId: number,
    query: AppointmentAvailabilityQuery
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    const staff = await this.resolveStaff(token);
    await this.assertStaffAppointment(staff, appointmentId);
    const parsedQuery = appointmentAvailabilityQuerySchema.parse(query);

    return this.appointmentService.listAvailabilityForStaff(
      staff.userId,
      staff.id,
      parsedQuery,
      appointmentId
    );
  }

  async listAvailability(
    token: string,
    query: AppointmentAvailabilityQuery
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    const staff = await this.resolveStaff(token);
    const parsedQuery = appointmentAvailabilityQuerySchema.parse(query);

    return this.appointmentService.listAvailabilityForStaff(staff.userId, staff.id, parsedQuery);
  }

  // Subject/offering options for the staff "new appointment" dialog, restricted
  // to clients, groups and offerings assigned to this staff member.
  async getCreateContext(token: string): Promise<StaffAppointmentCreateContext> {
    const staff = await this.resolveStaff(token);

    const [offerings, clients, groups] = await Promise.all([
      this.prisma.offering.findMany({
        where: {
          userId: staff.userId,
          deletedAt: null,
          OR: [
            { clientOfferings: { some: { staffId: staff.id } } },
            { clientGroups: { some: { staffId: staff.id } } }
          ]
        },
        orderBy: { createdAt: "asc" }
      }),
      this.prisma.client.findMany({
        where: {
          userId: staff.userId,
          archivedAt: null,
          clientOfferings: { some: { staffId: staff.id } }
        },
        include: clientWithOfferingsInclude,
        orderBy: { createdAt: "asc" }
      }),
      this.prisma.clientGroup.findMany({
        where: { userId: staff.userId, staffId: staff.id },
        include: clientGroupWithMembersInclude,
        orderBy: { createdAt: "asc" }
      })
    ]);

    return {
      offerings: offerings.map((offering) => offeringMapperExtend.toDTO(offering)),
      clients: clients.map((client) => clientMapperExtend.toDTO(client)),
      groups: groups.map((group) => clientGroupMapperExtend.toWithMembersDTO(group))
    };
  }

  async getClientOfferings(token: string, clientId: number): Promise<ClientOfferingDetailsDto[]> {
    const staff = await this.resolveStaff(token);

    const clientOfferings = await this.prisma.clientOffering.findMany({
      where: {
        clientId,
        staffId: staff.id,
        isActive: true,
        client: { userId: staff.userId, archivedAt: null },
        offering: { type: OfferingType.Individual }
      },
      include: clientOfferingDetailsInclude,
      orderBy: { createdAt: "asc" }
    });

    return clientOfferings.map((clientOffering) => toClientOfferingDetailsDTO(clientOffering));
  }
}
