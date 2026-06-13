import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  AppointmentStatus,
  BalanceTransactionReason,
  OfferingBillingMode,
  OfferingType,
  workingHourOverridesSchema,
  workingHoursSchema,
  type WorkingHourOverrideDto,
  type WorkingHourDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import {
  appointmentDetailsInclude,
  type AppointmentWithDetails
} from "../../../common/mappers/appointment.mapper";
import { PrismaService } from "../../../prisma/prisma.service";
import { resolvePublicTokenLookup } from "../../../common/utils/generate-public-token";
import { APPOINTMENT_ERRORS } from "../constants/appointment-errors.constants";

export type PrismaClientLike = Prisma.TransactionClient | PrismaService;

export type BalanceTransactionRecord = {
  id: number;
  clientOfferingId: number;
  unitsDelta: number;
};

export type IndividualClientOfferingSource = {
  id: number;
  offeringId: number;
  staffId: number | null;
};

export type GroupAppointmentSource = {
  groupId: number;
  offeringId: number;
  staffId: number | null;
  participantClientOfferingIds: number[];
};

export type PublicClientAppointmentSource = {
  id: number;
  userId: number;
};

export type PublicStaffAppointmentSource = {
  id: number;
  userId: number;
};

export type PublicClientOfferingAppointmentSource = {
  clientId: number;
  clientOfferingId: number;
  durationMinutes: number;
  offeringId: number;
  staffId: number | null;
  userId: number;
};

export type AppointmentBusyInterval = {
  id: number;
  startsAt: Date;
  endsAt: Date;
};

export type UserSchedulingSettings = {
  timeZone: string;
  workingHours: WorkingHourDto[];
  workingHourOverrides: WorkingHourOverrideDto[];
  clientRescheduleNoticeHours: number | null;
  appointmentGapMinutes: number;
};

@Injectable()
export class AppointmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  private client(tx?: PrismaClientLike): PrismaClientLike {
    return tx ?? this.prisma;
  }

  async requireOwned(
    userId: number,
    appointmentId: number,
    tx?: PrismaClientLike
  ): Promise<AppointmentWithDetails> {
    const appointment = await this.client(tx).appointment.findFirst({
      where: { id: appointmentId, userId },
      include: appointmentDetailsInclude
    });

    if (!appointment) {
      throw new NotFoundException(APPOINTMENT_ERRORS.NotFound);
    }

    return appointment;
  }

  async requirePublicClient(
    token: string,
    tx?: PrismaClientLike
  ): Promise<PublicClientAppointmentSource> {
    const lookupTokens = [...new Set([resolvePublicTokenLookup(token), token])];
    const client = await this.client(tx).client.findFirst({
      where: {
        publicToken: {
          in: lookupTokens
        },
        archivedAt: null
      },
      select: {
        id: true,
        userId: true
      }
    });

    if (!client) {
      throw new NotFoundException("Client not found");
    }

    return client;
  }

  async requirePublicStaff(
    token: string,
    tx?: PrismaClientLike
  ): Promise<PublicStaffAppointmentSource> {
    const lookupTokens = [...new Set([resolvePublicTokenLookup(token), token])];
    const staff = await this.client(tx).staff.findFirst({
      where: {
        publicToken: {
          in: lookupTokens
        }
      },
      select: {
        id: true,
        userId: true
      }
    });

    if (!staff) {
      throw new NotFoundException("Staff not found");
    }

    return staff;
  }

  async requirePublicClientAppointment(
    clientId: number,
    userId: number,
    appointmentId: number,
    tx?: PrismaClientLike
  ): Promise<AppointmentWithDetails> {
    const appointment = await this.client(tx).appointment.findFirst({
      where: {
        id: appointmentId,
        userId,
        participants: {
          some: { clientOffering: { clientId } }
        }
      },
      include: appointmentDetailsInclude
    });

    if (!appointment) {
      throw new NotFoundException(APPOINTMENT_ERRORS.NotFound);
    }

    return appointment;
  }

  async requireActiveIndividualClientOffering(
    userId: number,
    clientOfferingId: number,
    tx?: PrismaClientLike
  ): Promise<IndividualClientOfferingSource> {
    const clientOffering = await this.client(tx).clientOffering.findFirst({
      where: {
        id: clientOfferingId,
        isActive: true,
        client: { userId, archivedAt: null },
        offering: {
          deletedAt: null,
          type: OfferingType.Individual,
          billingMode: OfferingBillingMode.Package
        }
      },
      select: { id: true, offeringId: true, staffId: true }
    });

    if (!clientOffering) {
      throw new NotFoundException(APPOINTMENT_ERRORS.ClientOfferingNotFound);
    }

    return clientOffering;
  }

  async requirePublicActiveIndividualClientOffering(
    token: string,
    clientOfferingId: number,
    tx?: PrismaClientLike
  ): Promise<PublicClientOfferingAppointmentSource> {
    const lookupTokens = [...new Set([resolvePublicTokenLookup(token), token])];
    const clientOffering = await this.client(tx).clientOffering.findFirst({
      where: {
        id: clientOfferingId,
        isActive: true,
        client: {
          publicToken: {
            in: lookupTokens
          },
          archivedAt: null
        },
        offering: {
          deletedAt: null,
          type: OfferingType.Individual,
          billingMode: OfferingBillingMode.Package
        }
      },
      select: {
        id: true,
        offeringId: true,
        staffId: true,
        client: {
          select: {
            id: true,
            userId: true
          }
        },
        offering: {
          select: {
            duration: true
          }
        }
      }
    });

    if (!clientOffering || clientOffering.offering.duration === null) {
      throw new NotFoundException(APPOINTMENT_ERRORS.ClientOfferingNotFound);
    }

    return {
      clientId: clientOffering.client.id,
      clientOfferingId: clientOffering.id,
      durationMinutes: clientOffering.offering.duration,
      offeringId: clientOffering.offeringId,
      staffId: clientOffering.staffId,
      userId: clientOffering.client.userId
    };
  }

  async requireGroupAppointmentSource(
    userId: number,
    groupId: number,
    tx?: PrismaClientLike
  ): Promise<GroupAppointmentSource> {
    const group = await this.client(tx).clientGroup.findFirst({
      where: { id: groupId, userId },
      select: {
        id: true,
        offeringId: true,
        staffId: true,
        offering: {
          select: { id: true, deletedAt: true, type: true, billingMode: true }
        },
        members: {
          where: {
            client: { archivedAt: null }
          },
          orderBy: { createdAt: "asc" },
          select: {
            client: {
              select: {
                clientOfferings: {
                  where: { isActive: true },
                  select: { id: true, offeringId: true }
                }
              }
            }
          }
        }
      }
    });

    if (!group) {
      throw new NotFoundException(APPOINTMENT_ERRORS.GroupNotFound);
    }

    if (group.offeringId === null || group.offering === null) {
      throw new BadRequestException(APPOINTMENT_ERRORS.GroupMissingService);
    }

    if (group.offering.deletedAt !== null) {
      throw new BadRequestException(APPOINTMENT_ERRORS.GroupServiceUnavailable);
    }

    if (group.offering.type !== OfferingType.Group) {
      throw new BadRequestException(APPOINTMENT_ERRORS.GroupServiceMustBeGroupType);
    }

    if (group.offering.billingMode !== OfferingBillingMode.Package) {
      throw new BadRequestException(APPOINTMENT_ERRORS.SubscriptionServiceUnavailableForLessons);
    }

    if (group.members.length === 0) {
      throw new ConflictException(APPOINTMENT_ERRORS.GroupHasNoMembers);
    }

    const participantClientOfferingIds = group.members.map((member) => {
      const clientOffering = member.client.clientOfferings.find(
        (item) => item.offeringId === group.offeringId
      );

      if (!clientOffering) {
        throw new ConflictException(APPOINTMENT_ERRORS.GroupMembersMustHaveActiveService);
      }

      return clientOffering.id;
    });

    return {
      groupId: group.id,
      offeringId: group.offeringId,
      staffId: group.staffId,
      participantClientOfferingIds
    };
  }

  async getUserCancellationPolicyHours(
    userId: number,
    tx?: PrismaClientLike
  ): Promise<number | null> {
    const user = await this.client(tx).user.findUnique({
      where: { id: userId },
      select: { cancellationPolicyHours: true }
    });

    if (!user) {
      throw new NotFoundException(APPOINTMENT_ERRORS.UserNotFound);
    }

    return user.cancellationPolicyHours;
  }

  async getUserSchedulingSettings(
    userId: number,
    tx?: PrismaClientLike
  ): Promise<UserSchedulingSettings> {
    const user = await this.client(tx).user.findUnique({
      where: { id: userId },
      select: {
        timeZone: true,
        workingHours: true,
        workingHourOverrides: true,
        clientRescheduleNoticeHours: true,
        appointmentGapMinutes: true
      }
    });

    if (!user) {
      throw new NotFoundException(APPOINTMENT_ERRORS.UserNotFound);
    }

    const parsedWorkingHours = workingHoursSchema.safeParse(user.workingHours);
    const parsedWorkingHourOverrides = workingHourOverridesSchema.safeParse(
      user.workingHourOverrides
    );

    return {
      timeZone: user.timeZone,
      workingHours: parsedWorkingHours.success ? parsedWorkingHours.data : [],
      workingHourOverrides: parsedWorkingHourOverrides.success
        ? parsedWorkingHourOverrides.data
        : [],
      clientRescheduleNoticeHours: user.clientRescheduleNoticeHours,
      appointmentGapMinutes: user.appointmentGapMinutes
    };
  }

  // Resolves the scheduling owner's settings. When a staffId is provided and that
  // staff member has their own working hours configured, availability is driven by
  // the staff's hours/timezone (inheriting user-level gap & notice policy). If the
  // staff has no working hours, scheduling falls back to the user entirely, keeping
  // behavior identical for unconfigured staff.
  async getSchedulingSettings(
    userId: number,
    staffId: number | null,
    tx?: PrismaClientLike
  ): Promise<{ settings: UserSchedulingSettings; staffId: number | null }> {
    const userSettings = await this.getUserSchedulingSettings(userId, tx);

    if (staffId === null) {
      return { settings: userSettings, staffId: null };
    }

    const staff = await this.client(tx).staff.findFirst({
      where: { id: staffId, userId },
      select: { timeZone: true, workingHours: true, workingHourOverrides: true }
    });

    if (!staff) {
      return { settings: userSettings, staffId: null };
    }

    const parsedWorkingHours = workingHoursSchema.safeParse(staff.workingHours);
    const workingHours = parsedWorkingHours.success ? parsedWorkingHours.data : [];

    if (workingHours.length === 0) {
      return { settings: userSettings, staffId: null };
    }

    const parsedWorkingHourOverrides = workingHourOverridesSchema.safeParse(
      staff.workingHourOverrides
    );

    return {
      settings: {
        timeZone: staff.timeZone,
        workingHours,
        workingHourOverrides: parsedWorkingHourOverrides.success
          ? parsedWorkingHourOverrides.data
          : [],
        clientRescheduleNoticeHours: userSettings.clientRescheduleNoticeHours,
        appointmentGapMinutes: userSettings.appointmentGapMinutes
      },
      staffId
    };
  }

  async findOwnedInRange(
    userId: number,
    filters: { from?: Date; to?: Date; clientId?: number; groupId?: number; staffId?: number },
    tx?: PrismaClientLike
  ): Promise<AppointmentWithDetails[]> {
    const where: Prisma.AppointmentWhereInput = { userId };

    if (filters.from && filters.to) {
      where.startsAt = { gte: filters.from, lt: filters.to };
    }

    if (filters.clientId !== undefined) {
      where.participants = {
        some: { clientOffering: { clientId: filters.clientId } }
      };
    }

    if (filters.groupId !== undefined) {
      where.groupId = filters.groupId;
    }

    if (filters.staffId !== undefined) {
      where.staffId = filters.staffId;
    }

    return this.client(tx).appointment.findMany({
      where,
      include: appointmentDetailsInclude,
      orderBy: [{ startsAt: "asc" }, { id: "asc" }]
    });
  }

  async findElapsedScheduled(
    userId: number,
    now: Date,
    tx: PrismaClientLike,
    appointmentIds?: number[]
  ): Promise<AppointmentWithDetails[]> {
    const appointments = await this.client(tx).appointment.findMany({
      where: {
        userId,
        status: AppointmentStatus.Scheduled,
        endsAt: { lte: now },
        ...(appointmentIds ? { id: { in: appointmentIds } } : {})
      },
      include: appointmentDetailsInclude,
      orderBy: [{ endsAt: "asc" }, { id: "asc" }]
    });

    return appointments.filter(
      (appointment) =>
        appointment.completionManuallyUnmarkedAt === null ||
        appointment.completionManuallyUnmarkedAt < appointment.endsAt
    );
  }

  async hasOverlappingActiveAppointment(
    userId: number,
    range: {
      startsAt: Date;
      endsAt: Date;
      excludeAppointmentId?: number;
      staffId?: number | null;
    },
    tx?: PrismaClientLike
  ): Promise<boolean> {
    const overlapping = await this.client(tx).appointment.findFirst({
      where: {
        userId,
        status: { in: [AppointmentStatus.Scheduled, AppointmentStatus.Completed] },
        startsAt: { lt: range.endsAt },
        endsAt: { gt: range.startsAt },
        ...(range.staffId !== undefined ? { staffId: range.staffId } : {}),
        ...(range.excludeAppointmentId !== undefined
          ? { id: { not: range.excludeAppointmentId } }
          : {})
      },
      select: { id: true }
    });

    return overlapping !== null;
  }

  async findActiveBusyIntervals(
    userId: number,
    range: { startsAt: Date; endsAt: Date; excludeAppointmentId?: number; staffId?: number | null },
    tx?: PrismaClientLike
  ): Promise<AppointmentBusyInterval[]> {
    return this.client(tx).appointment.findMany({
      where: {
        userId,
        status: { in: [AppointmentStatus.Scheduled, AppointmentStatus.Completed] },
        startsAt: { lt: range.endsAt },
        endsAt: { gt: range.startsAt },
        // `staffId: number` scopes to a staff member's calendar, `staffId: null`
        // scopes to the owner's own (unassigned) appointments, and `undefined`
        // leaves busy times unfiltered across the whole account.
        ...(range.staffId !== undefined ? { staffId: range.staffId } : {}),
        ...(range.excludeAppointmentId !== undefined
          ? { id: { not: range.excludeAppointmentId } }
          : {})
      },
      select: {
        id: true,
        startsAt: true,
        endsAt: true
      },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }]
    });
  }

  async listCompletionTransactions(
    appointmentId: number,
    tx?: PrismaClientLike
  ): Promise<BalanceTransactionRecord[]> {
    return this.client(tx).balanceTransaction.findMany({
      where: {
        appointmentId,
        reason: BalanceTransactionReason.AppointmentCompleted
      },
      select: { id: true, clientOfferingId: true, unitsDelta: true }
    });
  }

  async listCancellationPolicyTransactions(
    appointmentId: number,
    tx?: PrismaClientLike
  ): Promise<BalanceTransactionRecord[]> {
    return this.client(tx).balanceTransaction.findMany({
      where: {
        appointmentId,
        reason: {
          in: [BalanceTransactionReason.LateCancellation, BalanceTransactionReason.LateReschedule]
        }
      },
      select: { id: true, clientOfferingId: true, unitsDelta: true }
    });
  }
}
