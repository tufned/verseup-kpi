import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import {
  AppointmentStatus,
  AppointmentType,
  BalanceTransactionReason,
  appointmentCancelDtoSchema,
  type AppointmentCancelDto,
  type AppointmentDto,
  type AppointmentUndoChargeResultDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import { appointmentMapperExtend } from "../../../common/mappers/appointment.mapper";
import { PrismaService } from "../../../prisma/prisma.service";
import { APPOINTMENT_ERRORS } from "../constants/appointment-errors.constants";
import { assertCancellable, assertHasParticipants } from "../policies/appointment-state.policy";
import { AppointmentRepository } from "../repositories/appointment.repository";
import { ensureAffectedSingleRow } from "../utils/appointment-tx.util";
import { AppointmentAutoCompleteService } from "./appointment-auto-complete.service";
import { AppointmentChargeService } from "./appointment-charge.service";
import { AppointmentNotificationService } from "./appointment-notification.service";
import { AppointmentSeriesService } from "./appointment-series.service";
import { CancellationPolicyService } from "./cancellation-policy.service";

function normalizeOptionalText(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}

@Injectable()
export class AppointmentCancellationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: AppointmentRepository,
    private readonly chargeService: AppointmentChargeService,
    private readonly autoCompleteService: AppointmentAutoCompleteService,
    private readonly policyService: CancellationPolicyService,
    private readonly notificationService: AppointmentNotificationService,
    private readonly seriesService: AppointmentSeriesService
  ) {}

  async cancel(
    userId: number,
    appointmentId: number,
    payload: AppointmentCancelDto
  ): Promise<AppointmentDto> {
    const parsedPayload = appointmentCancelDtoSchema.parse(payload);

    return this.cancelOwnedAppointment(
      userId,
      appointmentId,
      parsedPayload.applyCancellationPolicy,
      undefined,
      undefined,
      parsedPayload.scope ?? "single",
      normalizeOptionalText(parsedPayload.clientCancellationComment ?? null)
    );
  }

  async cancelForPublicClient(
    token: string,
    appointmentId: number,
    payload: AppointmentCancelDto = {}
  ): Promise<AppointmentDto> {
    const parsedPayload = appointmentCancelDtoSchema.parse(payload);

    return this.prisma.$transaction(async (tx) => {
      const client = await this.repo.requirePublicClient(token, tx);

      return this.cancelOwnedAppointment(
        client.userId,
        appointmentId,
        undefined,
        tx,
        client.id,
        "single",
        normalizeOptionalText(parsedPayload.clientCancellationComment ?? null)
      );
    });
  }

  private async cancelOwnedAppointment(
    userId: number,
    appointmentId: number,
    applyCancellationPolicy: boolean | undefined,
    existingTx?: Prisma.TransactionClient,
    publicClientId?: number,
    scope: "single" | "thisAndFollowing" = "single",
    clientCancellationComment: string | null = null
  ): Promise<AppointmentDto> {
    const run = async (tx: Prisma.TransactionClient) => {
      await this.autoCompleteService.run(tx, userId, [appointmentId]);
      const appointment = await this.repo.requireOwned(userId, appointmentId, tx);

      if (
        publicClientId !== undefined &&
        !appointment.participants.some(
          (participant) => participant.clientOffering.clientId === publicClientId
        )
      ) {
        throw new NotFoundException(APPOINTMENT_ERRORS.NotFound);
      }

      if (publicClientId !== undefined && appointment.type === AppointmentType.Group) {
        throw new ConflictException(APPOINTMENT_ERRORS.PublicGroupCancellationForbidden);
      }

      assertCancellable(appointment);
      assertHasParticipants(appointment);

      const now = new Date();
      const completionTransactions = await this.repo.listCompletionTransactions(appointment.id, tx);
      const policyDecision = await this.policyService.evaluate(
        tx,
        userId,
        appointment,
        applyCancellationPolicy,
        now
      );

      const result = await tx.appointment.updateMany({
        where: {
          id: appointmentId,
          userId,
          status: { in: [AppointmentStatus.Scheduled, AppointmentStatus.Completed] }
        },
        data: {
          status: AppointmentStatus.Cancelled,
          cancelledAt: now,
          completionManuallyUnmarkedAt: null
        }
      });

      ensureAffectedSingleRow(result, APPOINTMENT_ERRORS.NoLongerScheduled);

      await this.chargeService.syncCompletionCharge(tx, completionTransactions, false);
      await this.chargeService.syncCancellationPolicyCharge(
        tx,
        appointment,
        policyDecision.existingTransactions,
        policyDecision.shouldApply,
        BalanceTransactionReason.LateCancellation
      );

      const updatedAppointment = await this.repo.requireOwned(userId, appointmentId, tx);

      if (publicClientId === undefined && scope === "thisAndFollowing") {
        await this.seriesService.stopFollowing(tx, updatedAppointment, { keepSelected: true });
      }

      if (publicClientId === undefined) {
        await this.notificationService.notifyClientsAboutTutorCancellation(updatedAppointment);
      } else {
        await this.notificationService.notifyTutorAboutClientCancellation(
          tx,
          updatedAppointment,
          publicClientId,
          clientCancellationComment
        );
      }

      return publicClientId === undefined
        ? appointmentMapperExtend.toDTO(updatedAppointment)
        : appointmentMapperExtend.toPublicClientDTO(updatedAppointment, publicClientId);
    };

    return existingTx ? run(existingTx) : this.prisma.$transaction(run);
  }

  async uncancel(userId: number, appointmentId: number): Promise<AppointmentDto> {
    return this.prisma.$transaction(async (tx) => {
      const appointment = await this.repo.requireOwned(userId, appointmentId, tx);

      if (appointment.status !== AppointmentStatus.Cancelled) {
        throw new ConflictException(APPOINTMENT_ERRORS.OnlyCancelledToUncancel);
      }

      const policyTransactions = await this.repo.listCancellationPolicyTransactions(
        appointment.id,
        tx
      );
      const now = new Date();

      const result = await tx.appointment.updateMany({
        where: { id: appointmentId, userId, status: AppointmentStatus.Cancelled },
        data: {
          status: AppointmentStatus.Scheduled,
          cancelledAt: null,
          completionManuallyUnmarkedAt: appointment.endsAt <= now ? now : null
        }
      });

      ensureAffectedSingleRow(result, APPOINTMENT_ERRORS.NoLongerCancelled);

      await this.chargeService.syncCancellationPolicyCharge(
        tx,
        appointment,
        policyTransactions,
        false,
        BalanceTransactionReason.LateCancellation
      );

      return appointmentMapperExtend.toDTO(await this.repo.requireOwned(userId, appointmentId, tx));
    });
  }

  async undoCharge(userId: number, appointmentId: number): Promise<AppointmentUndoChargeResultDto> {
    return this.prisma.$transaction(async (tx) => {
      const appointment = await this.repo.requireOwned(userId, appointmentId, tx);
      const policyTransactions = await this.repo.listCancellationPolicyTransactions(
        appointment.id,
        tx
      );

      if (policyTransactions.length === 0) {
        throw new ConflictException(APPOINTMENT_ERRORS.NoChargeToUndo);
      }

      if (
        appointment.status !== AppointmentStatus.Scheduled &&
        appointment.status !== AppointmentStatus.Rescheduled
      ) {
        throw new ConflictException(APPOINTMENT_ERRORS.OnlyScheduledOrRescheduledToUndoCharge);
      }

      await this.chargeService.syncCancellationPolicyCharge(
        tx,
        appointment,
        policyTransactions,
        false,
        BalanceTransactionReason.LateCancellation
      );

      if (appointment.status === AppointmentStatus.Scheduled) {
        return {
          appointment: appointmentMapperExtend.toDTO(
            await this.repo.requireOwned(userId, appointmentId, tx)
          )
        };
      }

      const result = await tx.appointment.deleteMany({
        where: { id: appointmentId, userId, status: AppointmentStatus.Rescheduled }
      });

      ensureAffectedSingleRow(result, APPOINTMENT_ERRORS.CannotUndoChargeAnymore);

      return { appointment: null };
    });
  }
}
