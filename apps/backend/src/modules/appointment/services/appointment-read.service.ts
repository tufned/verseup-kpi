import { Injectable } from "@nestjs/common";
import { type AppointmentDto } from "@verseup/core";
import { appointmentMapperExtend } from "../../../common/mappers/appointment.mapper";
import { PrismaService } from "../../../prisma/prisma.service";
import {
  appointmentListQuerySchema,
  type AppointmentListQuery
} from "../dto/appointment-list.query";
import { AppointmentRepository } from "../repositories/appointment.repository";
import { AppointmentAutoCompleteService } from "./appointment-auto-complete.service";

@Injectable()
export class AppointmentReadService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: AppointmentRepository,
    private readonly autoCompleteService: AppointmentAutoCompleteService
  ) {}

  async findById(userId: number, appointmentId: number): Promise<AppointmentDto> {
    return this.prisma.$transaction(async (tx) => {
      await this.autoCompleteService.run(tx, userId, [appointmentId]);
      const appointment = await this.repo.requireOwned(userId, appointmentId, tx);
      return appointmentMapperExtend.toDTO(appointment);
    });
  }

  async findForPublicClient(token: string, appointmentId: number): Promise<AppointmentDto> {
    return this.prisma.$transaction(async (tx) => {
      const client = await this.repo.requirePublicClient(token, tx);

      await this.autoCompleteService.run(tx, client.userId, [appointmentId]);
      const appointment = await this.repo.requirePublicClientAppointment(
        client.id,
        client.userId,
        appointmentId,
        tx
      );

      return appointmentMapperExtend.toPublicClientDTO(appointment, client.id);
    });
  }

  async list(userId: number, query: AppointmentListQuery): Promise<AppointmentDto[]> {
    const parsedQuery = appointmentListQuerySchema.parse(query);

    return this.prisma.$transaction(async (tx) => {
      await this.autoCompleteService.run(tx, userId);
      const appointments = await this.repo.findOwnedInRange(userId, parsedQuery, tx);
      return appointments.map(appointmentMapperExtend.toDTO);
    });
  }

  async listForPublicClient(token: string): Promise<AppointmentDto[]> {
    return this.prisma.$transaction(async (tx) => {
      const client = await this.repo.requirePublicClient(token, tx);

      await this.autoCompleteService.run(tx, client.userId);
      const appointments = await this.repo.findOwnedInRange(
        client.userId,
        { clientId: client.id },
        tx
      );

      return appointments.map((appointment) =>
        appointmentMapperExtend.toPublicClientDTO(appointment, client.id)
      );
    });
  }

  async listForPublicStaff(token: string): Promise<AppointmentDto[]> {
    return this.prisma.$transaction(async (tx) => {
      const staff = await this.repo.requirePublicStaff(token, tx);

      await this.autoCompleteService.run(tx, staff.userId);
      const appointments = await this.repo.findOwnedInRange(
        staff.userId,
        { staffId: staff.id },
        tx
      );

      return appointments.map(appointmentMapperExtend.toDTO);
    });
  }
}
