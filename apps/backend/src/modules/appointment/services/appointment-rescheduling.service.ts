import { ConflictException, Injectable } from "@nestjs/common";
import {
  AppointmentStatus,
  BalanceTransactionReason,
  appointmentRescheduleDtoSchema,
  type AppointmentRescheduleDto,
  type AppointmentRescheduleResultDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import {
  appointmentDetailsInclude,
  appointmentMapperExtend,
  type AppointmentWithDetails
} from "../../../common/mappers/appointment.mapper";
import { PrismaService } from "../../../prisma/prisma.service";
import { APPOINTMENT_ERRORS } from "../constants/appointment-errors.constants";
import {
  assertHasParticipants,
  assertReschedulable,
  assertValidAppointmentWindow
} from "../policies/appointment-state.policy";
import {
  AppointmentRepository,
  type BalanceTransactionRecord
} from "../repositories/appointment.repository";
import { ensureAffectedSingleRow } from "../utils/appointment-tx.util";
import { AppointmentAutoCompleteService } from "./appointment-auto-complete.service";
import { AppointmentAvailabilityService } from "./appointment-availability.service";
import { AppointmentChargeService } from "./appointment-charge.service";
import { AppointmentNotificationService } from "./appointment-notification.service";
import { AppointmentSeriesService } from "./appointment-series.service";
import { CancellationPolicyService } from "./cancellation-policy.service";

const RESCHEDULABLE_STATUSES = [
  AppointmentStatus.Scheduled,
  AppointmentStatus.Cancelled,
  AppointmentStatus.Completed
];

type ChargeContext = {
  completionTransactions: BalanceTransactionRecord[];
  policyTransactions: BalanceTransactionRecord[];
};

@Injectable()
export class AppointmentReschedulingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: AppointmentRepository,
    private readonly chargeService: AppointmentChargeService,
    private readonly availabilityService: AppointmentAvailabilityService,
    private readonly autoCompleteService: AppointmentAutoCompleteService,
    private readonly policyService: CancellationPolicyService,
    private readonly notificationService: AppointmentNotificationService,
    private readonly seriesService: AppointmentSeriesService
  ) {}

  async reschedule(
    userId: number,
    appointmentId: number,
    payload: AppointmentRescheduleDto
  ): Promise<AppointmentRescheduleResultDto> {
    const parsedPayload = appointmentRescheduleDtoSchema.parse(payload);

    return this.prisma.$transaction((tx) =>
      this.rescheduleOwnedInTransaction(tx, userId, appointmentId, parsedPayload)
    );
  }

  async rescheduleForPublicClient(
    token: string,
    appointmentId: number,
    payload: AppointmentRescheduleDto
  ): Promise<AppointmentRescheduleResultDto> {
    const parsedPayload = appointmentRescheduleDtoSchema.parse(payload);

    return this.prisma.$transaction(async (tx) => {
      const context = await this.availabilityService.requirePublicIndividualAppointmentContext(
        tx,
        token,
        appointmentId
      );
      const publicPayload: AppointmentRescheduleDto = {
        startsAt: parsedPayload.startsAt,
        endsAt: new Date(parsedPayload.startsAt.getTime() + context.durationMinutes * 60_000),
        clientRescheduleComment: parsedPayload.clientRescheduleComment
      };

      await this.availabilityService.assertRangeAvailable(
        tx,
        context.userId,
        {
          startsAt: publicPayload.startsAt,
          endsAt: publicPayload.endsAt
        },
        appointmentId,
        { enforceClientNotice: true, staffId: context.staffId }
      );

      return this.rescheduleOwnedInTransaction(
        tx,
        context.userId,
        appointmentId,
        publicPayload,
        context.clientId
      );
    });
  }

  private async rescheduleOwnedInTransaction(
    tx: Prisma.TransactionClient,
    userId: number,
    appointmentId: number,
    parsedPayload: AppointmentRescheduleDto,
    publicClientId?: number
  ): Promise<AppointmentRescheduleResultDto> {
    await this.autoCompleteService.run(tx, userId, [appointmentId]);
    const appointment = await this.repo.requireOwned(userId, appointmentId, tx);
    assertReschedulable(appointment);
    assertHasParticipants(appointment);
    assertValidAppointmentWindow(parsedPayload.startsAt, parsedPayload.endsAt);

    const hasOverlap = await this.repo.hasOverlappingActiveAppointment(
      userId,
      {
        startsAt: parsedPayload.startsAt,
        endsAt: parsedPayload.endsAt,
        excludeAppointmentId: appointment.id,
        staffId: appointment.staffId
      },
      tx
    );

    if (hasOverlap) {
      throw new ConflictException(APPOINTMENT_ERRORS.OverlappingAppointment);
    }

    const now = new Date();
    const completionTransactions = await this.repo.listCompletionTransactions(appointment.id, tx);
    const policyDecision = await this.policyService.evaluate(
      tx,
      userId,
      appointment,
      parsedPayload.applyCancellationPolicy,
      now
    );

    const chargeContext: ChargeContext = {
      completionTransactions,
      policyTransactions: policyDecision.existingTransactions
    };
    const shouldSplitSeries =
      publicClientId === undefined && parsedPayload.scope === "thisAndFollowing";

    return policyDecision.shouldApply && !shouldSplitSeries
      ? this.replaceWithNew(tx, userId, appointment, parsedPayload, chargeContext, publicClientId)
      : this.shiftInPlace(tx, userId, appointment, parsedPayload, chargeContext, publicClientId);
  }

  private async replaceWithNew(
    tx: Prisma.TransactionClient,
    userId: number,
    appointment: AppointmentWithDetails,
    payload: AppointmentRescheduleDto,
    charge: ChargeContext,
    publicClientId?: number
  ): Promise<AppointmentRescheduleResultDto> {
    const result = await tx.appointment.updateMany({
      where: { id: appointment.id, userId, status: { in: RESCHEDULABLE_STATUSES } },
      data: {
        status: AppointmentStatus.Rescheduled,
        cancelledAt: null,
        completionManuallyUnmarkedAt: null
      }
    });

    ensureAffectedSingleRow(result, APPOINTMENT_ERRORS.NoLongerReschedulable);

    await this.chargeService.syncCompletionCharge(tx, charge.completionTransactions, false);
    await this.chargeService.syncCancellationPolicyCharge(
      tx,
      appointment,
      charge.policyTransactions,
      true,
      BalanceTransactionReason.LateReschedule
    );

    const replacement = await tx.appointment.create({
      data: {
        userId,
        groupId: appointment.groupId,
        offeringId: appointment.offeringId,
        staffId: appointment.staffId,
        type: appointment.type,
        startsAt: payload.startsAt,
        endsAt: payload.endsAt,
        topic: appointment.topic,
        note: appointment.note,
        publicNote: appointment.publicNote,
        clientRescheduleComment: resolveClientRescheduleComment(
          appointment.clientRescheduleComment,
          payload,
          publicClientId
        ),
        participants: {
          create: appointment.participants.map((participant) => ({
            clientOfferingId: participant.clientOffering.id
          }))
        }
      },
      include: appointmentDetailsInclude
    });

    const rescheduledAppointment = this.mapAppointment(
      await this.repo.requireOwned(userId, appointment.id, tx),
      publicClientId
    );
    const replacementAppointment = this.mapAppointment(replacement, publicClientId);

    if (publicClientId === undefined) {
      await this.notificationService.notifyClientsAboutTutorReschedule(appointment, replacement);
    } else {
      await this.notificationService.notifyTutorAboutClientReschedule(
        tx,
        appointment,
        replacement,
        publicClientId
      );
    }

    return {
      appointment: rescheduledAppointment,
      replacementAppointment
    };
  }

  private async shiftInPlace(
    tx: Prisma.TransactionClient,
    userId: number,
    appointment: AppointmentWithDetails,
    payload: AppointmentRescheduleDto,
    charge: ChargeContext,
    publicClientId?: number
  ): Promise<AppointmentRescheduleResultDto> {
    const result = await tx.appointment.updateMany({
      where: { id: appointment.id, userId, status: { in: RESCHEDULABLE_STATUSES } },
      data: {
        startsAt: payload.startsAt,
        endsAt: payload.endsAt,
        status: AppointmentStatus.Scheduled,
        cancelledAt: null,
        clientReminderSentAt: null,
        completionManuallyUnmarkedAt: null,
        clientRescheduleComment: resolveClientRescheduleComment(
          appointment.clientRescheduleComment,
          payload,
          publicClientId
        )
      }
    });

    ensureAffectedSingleRow(result, APPOINTMENT_ERRORS.NoLongerReschedulable);

    await this.chargeService.syncCompletionCharge(tx, charge.completionTransactions, false);
    await this.chargeService.syncCancellationPolicyCharge(
      tx,
      appointment,
      charge.policyTransactions,
      false,
      BalanceTransactionReason.LateReschedule
    );

    const updatedAppointment = await this.repo.requireOwned(userId, appointment.id, tx);

    if (publicClientId === undefined && payload.scope === "thisAndFollowing") {
      await this.seriesService.splitAndCreateFollowing(tx, updatedAppointment, {
        startsAt: updatedAppointment.startsAt,
        endsAt: updatedAppointment.endsAt,
        topic: updatedAppointment.topic,
        note: updatedAppointment.note,
        publicNote: updatedAppointment.publicNote,
        recurrence: payload.recurrence
      });
    }

    if (publicClientId === undefined) {
      await this.notificationService.notifyClientsAboutTutorReschedule(
        appointment,
        updatedAppointment
      );
    } else {
      await this.notificationService.notifyTutorAboutClientReschedule(
        tx,
        appointment,
        updatedAppointment,
        publicClientId
      );
    }

    return {
      appointment: this.mapAppointment(updatedAppointment, publicClientId),
      replacementAppointment: null
    };
  }

  private mapAppointment(appointment: AppointmentWithDetails, publicClientId?: number) {
    return publicClientId === undefined
      ? appointmentMapperExtend.toDTO(appointment)
      : appointmentMapperExtend.toPublicClientDTO(appointment, publicClientId);
  }
}

function resolveClientRescheduleComment(
  currentComment: string | null,
  payload: AppointmentRescheduleDto,
  publicClientId?: number
): string | null {
  if (payload.clientRescheduleComment === undefined) {
    return currentComment;
  }

  const normalizedComment = normalizeOptionalText(payload.clientRescheduleComment);

  if (publicClientId !== undefined && normalizedComment === null) {
    return currentComment;
  }

  return normalizedComment;
}

function normalizeOptionalText(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const normalized = value.trim();

  return normalized.length > 0 ? normalized : null;
}
