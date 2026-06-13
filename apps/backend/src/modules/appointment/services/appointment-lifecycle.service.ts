import { ConflictException, Injectable } from "@nestjs/common";
import {
  AppointmentStatus,
  BalanceTransactionReason,
  appointmentUpdateDtoSchema,
  type AppointmentDto,
  type AppointmentUpdateDto
} from "@verseup/core";
import { appointmentMapperExtend } from "../../../common/mappers/appointment.mapper";
import { PrismaService } from "../../../prisma/prisma.service";
import { APPOINTMENT_ERRORS } from "../constants/appointment-errors.constants";
import {
  assertCompletable,
  assertHasParticipants,
  assertRemovable,
  assertValidAppointmentWindow
} from "../policies/appointment-state.policy";
import { AppointmentRepository } from "../repositories/appointment.repository";
import { ensureAffectedSingleRow, updateScheduledOrThrow } from "../utils/appointment-tx.util";
import { AppointmentAutoCompleteService } from "./appointment-auto-complete.service";
import { AppointmentChargeService } from "./appointment-charge.service";
import { AppointmentSeriesService } from "./appointment-series.service";

@Injectable()
export class AppointmentLifecycleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: AppointmentRepository,
    private readonly chargeService: AppointmentChargeService,
    private readonly autoCompleteService: AppointmentAutoCompleteService,
    private readonly seriesService: AppointmentSeriesService
  ) {}

  async update(
    userId: number,
    appointmentId: number,
    payload: AppointmentUpdateDto
  ): Promise<AppointmentDto> {
    const parsedPayload = appointmentUpdateDtoSchema.parse(payload);
    const { scope = "single", ...appointmentPatch } = parsedPayload;

    return this.prisma.$transaction(async (tx) => {
      await this.autoCompleteService.run(tx, userId, [appointmentId]);
      const appointment = await this.repo.requireOwned(userId, appointmentId, tx);

      const nextStartsAt = appointmentPatch.startsAt ?? appointment.startsAt;
      const nextEndsAt = appointmentPatch.endsAt ?? appointment.endsAt;
      assertValidAppointmentWindow(nextStartsAt, nextEndsAt);

      if (Object.keys(appointmentPatch).length === 0) {
        return appointmentMapperExtend.toDTO(appointment);
      }

      const isWindowChanging =
        appointmentPatch.startsAt !== undefined || appointmentPatch.endsAt !== undefined;

      const result = await tx.appointment.updateMany({
        where: { id: appointmentId, userId },
        data: {
          ...appointmentPatch,
          ...(isWindowChanging
            ? {
                clientReminderSentAt: null,
                completionManuallyUnmarkedAt: null
              }
            : {})
        }
      });
      ensureAffectedSingleRow(result, APPOINTMENT_ERRORS.NotFound);

      const updated = await this.repo.requireOwned(userId, appointmentId, tx);

      if (scope === "thisAndFollowing") {
        await this.seriesService.splitAndCreateFollowing(tx, updated, {
          startsAt: updated.startsAt,
          endsAt: updated.endsAt,
          topic: updated.topic,
          note: updated.note,
          publicNote: updated.publicNote
        });

        return appointmentMapperExtend.toDTO(
          await this.repo.requireOwned(userId, appointmentId, tx)
        );
      }

      return appointmentMapperExtend.toDTO(updated);
    });
  }

  async complete(userId: number, appointmentId: number): Promise<AppointmentDto> {
    return this.prisma.$transaction(async (tx) => {
      await this.autoCompleteService.run(tx, userId, [appointmentId]);
      const appointment = await this.repo.requireOwned(userId, appointmentId, tx);

      if (appointment.status === AppointmentStatus.Completed) {
        return appointmentMapperExtend.toDTO(appointment);
      }

      assertCompletable(appointment);
      assertHasParticipants(appointment);

      await updateScheduledOrThrow(tx, userId, appointmentId, {
        status: AppointmentStatus.Completed,
        completionManuallyUnmarkedAt: null
      });

      await this.chargeService.chargeParticipants(
        tx,
        appointment,
        BalanceTransactionReason.AppointmentCompleted,
        -1
      );

      return appointmentMapperExtend.toDTO(await this.repo.requireOwned(userId, appointmentId, tx));
    });
  }

  async uncomplete(userId: number, appointmentId: number): Promise<AppointmentDto> {
    return this.prisma.$transaction(async (tx) => {
      await this.autoCompleteService.run(tx, userId, [appointmentId]);
      const appointment = await this.repo.requireOwned(userId, appointmentId, tx);

      if (
        appointment.status === AppointmentStatus.Scheduled &&
        appointment.completionManuallyUnmarkedAt !== null
      ) {
        return appointmentMapperExtend.toDTO(appointment);
      }

      if (appointment.status !== AppointmentStatus.Completed) {
        throw new ConflictException(APPOINTMENT_ERRORS.OnlyCompletedToUncomplete);
      }

      const completionTransactions = await this.repo.listCompletionTransactions(appointment.id, tx);

      const result = await tx.appointment.updateMany({
        where: { id: appointmentId, userId, status: AppointmentStatus.Completed },
        data: {
          status: AppointmentStatus.Scheduled,
          completionManuallyUnmarkedAt: new Date()
        }
      });

      ensureAffectedSingleRow(result, APPOINTMENT_ERRORS.NoLongerCompleted);

      await this.chargeService.syncCompletionCharge(tx, completionTransactions, false);

      return appointmentMapperExtend.toDTO(await this.repo.requireOwned(userId, appointmentId, tx));
    });
  }

  async remove(
    userId: number,
    appointmentId: number,
    scope: "single" | "thisAndFollowing" = "single"
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const appointment = await this.repo.requireOwned(userId, appointmentId, tx);
      assertRemovable(appointment);

      if (scope === "thisAndFollowing") {
        await this.seriesService.stopFollowing(tx, appointment, { keepSelected: false });
      } else {
        await this.seriesService.createSingleException(tx, appointment);
      }

      const result = await tx.appointment.deleteMany({
        where: {
          id: appointmentId,
          userId,
          status: { in: [AppointmentStatus.Scheduled, AppointmentStatus.Cancelled] }
        }
      });

      ensureAffectedSingleRow(result, APPOINTMENT_ERRORS.NoLongerScheduled);
    });
  }
}
