import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import {
  AppointmentStatus,
  AppointmentType,
  OfferingType,
  StaffEarningStatus,
  getAppAccessState,
  type StaffAssignableTargetDto,
  type StaffAssignmentDto,
  type StaffAssignmentKind,
  type StaffCreateDto,
  type StaffDetailDto,
  type StaffEarningCreateDto,
  type StaffEarningDto,
  type StaffListItemDto,
  type StaffOfferingRateUpdateDto,
  type StaffUpdateDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import {
  DEFAULT_STAFF_CURRENCY,
  toStaffDto,
  toStaffEarningDto,
  toStaffOfferingRateDto
} from "../../common/mappers/staff.mapper";
import {
  generatePublicAccessCode,
  generatePublicToken,
  toPublicTokenSlug
} from "../../common/utils/generate-public-token";
import { assertStaffOwnership } from "./staff.helpers";

const earningContextInclude = {
  clientOffering: {
    select: {
      client: { select: { name: true } },
      offering: { select: { title: true } }
    }
  }
} satisfies Prisma.StaffEarningInclude;

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  private async getUserCurrency(userId: number): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { currency: true }
    });

    return user?.currency ?? DEFAULT_STAFF_CURRENCY;
  }

  async findAll(userId: number): Promise<StaffListItemDto[]> {
    const [staff, currency] = await Promise.all([
      this.prisma.staff.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
        include: {
          _count: { select: { clientOfferings: true, clientGroups: true } },
          earnings: {
            where: { status: StaffEarningStatus.Accrued },
            select: { amount: true }
          }
        }
      }),
      this.getUserCurrency(userId)
    ]);

    return staff.map((member) => {
      const pendingAmount = member.earnings.reduce(
        (sum, earning) => sum + Number(earning.amount),
        0
      );

      return {
        ...toStaffDto(member),
        clientsCount: member._count.clientOfferings + member._count.clientGroups,
        pendingAmount,
        currency
      } satisfies StaffListItemDto;
    });
  }

  async findOne(userId: number, id: number): Promise<StaffDetailDto> {
    await assertStaffOwnership(this.prisma, userId, id);

    const staff = await this.prisma.staff.findFirstOrThrow({
      where: { id, userId },
      include: {
        clientOfferings: {
          where: { client: { archivedAt: null } },
          select: {
            id: true,
            client: { select: { id: true, name: true, avatar: true } },
            offering: { select: { id: true, title: true } }
          },
          orderBy: { createdAt: "asc" }
        },
        clientGroups: {
          select: {
            id: true,
            title: true,
            offering: { select: { id: true, title: true } },
            members: {
              where: { client: { archivedAt: null } },
              select: { client: { select: { id: true, name: true, avatar: true } } },
              orderBy: { createdAt: "asc" }
            }
          },
          orderBy: { createdAt: "asc" }
        },
        offeringRates: { select: { offeringId: true, mode: true, value: true } },
        earnings: { select: { amount: true, currency: true, status: true } }
      }
    });

    const currency = await this.getUserCurrency(userId);
    let accruedAmount = 0;
    let paidAmount = 0;

    for (const earning of staff.earnings) {
      if (earning.status === StaffEarningStatus.Paid) {
        if (earning.currency === currency) {
          paidAmount += Number(earning.amount);
        }
      } else {
        if (earning.currency === currency) {
          accruedAmount += Number(earning.amount);
        }
      }
    }

    const assignments: StaffAssignmentDto[] = [
      ...staff.clientOfferings.map((clientOffering) => ({
        kind: "clientOffering" as const,
        id: clientOffering.id,
        title: clientOffering.offering.title,
        subtitle: clientOffering.client.name,
        members: [
          {
            id: clientOffering.client.id,
            name: clientOffering.client.name,
            avatar: clientOffering.client.avatar
          }
        ]
      })),
      ...staff.clientGroups.map((group) => ({
        kind: "group" as const,
        id: group.id,
        title: group.offering?.title ?? group.title,
        subtitle: group.title,
        members: group.members.map((member) => ({
          id: member.client.id,
          name: member.client.name,
          avatar: member.client.avatar
        }))
      }))
    ];

    const offeringTitles = new Map<number, string>();
    for (const clientOffering of staff.clientOfferings) {
      offeringTitles.set(clientOffering.offering.id, clientOffering.offering.title);
    }
    for (const group of staff.clientGroups) {
      if (group.offering) {
        offeringTitles.set(group.offering.id, group.offering.title);
      }
    }

    const rateByOffering = new Map(staff.offeringRates.map((rate) => [rate.offeringId, rate]));

    const compensations = [...offeringTitles.entries()]
      .sort(([, leftTitle], [, rightTitle]) => leftTitle.localeCompare(rightTitle))
      .map(([offeringId, offeringTitle]) =>
        toStaffOfferingRateDto({
          offeringId,
          offeringTitle,
          currency,
          rate: rateByOffering.get(offeringId) ?? null
        })
      );

    return {
      ...toStaffDto(staff),
      publicToken: toPublicTokenSlug(staff.publicToken),
      publicAccessCode: staff.publicAccessCode,
      assignments,
      compensations,
      earningsSummary: { currency, accruedAmount, paidAmount }
    } satisfies StaffDetailDto;
  }

  async updateOfferingRate(
    userId: number,
    id: number,
    offeringId: number,
    dto: StaffOfferingRateUpdateDto
  ): Promise<StaffDetailDto> {
    await assertStaffOwnership(this.prisma, userId, id);

    const offering = await this.prisma.offering.findFirst({
      where: { id: offeringId, userId },
      select: { id: true }
    });

    if (!offering) {
      throw new NotFoundException("Service not found");
    }

    await this.prisma.staffOfferingRate.upsert({
      where: { staffId_offeringId: { staffId: id, offeringId } },
      create: { staffId: id, offeringId, mode: dto.mode, value: dto.value },
      update: { mode: dto.mode, value: dto.value }
    });

    return this.findOne(userId, id);
  }

  async findAssignableTargets(userId: number): Promise<StaffAssignableTargetDto[]> {
    const [clientOfferings, groups] = await Promise.all([
      this.prisma.clientOffering.findMany({
        where: { client: { userId }, offering: { type: OfferingType.Individual } },
        select: {
          id: true,
          staffId: true,
          client: { select: { id: true, name: true, avatar: true } },
          offering: { select: { id: true, title: true } },
          staff: { select: { id: true, name: true, avatar: true } }
        },
        orderBy: { createdAt: "asc" }
      }),
      this.prisma.clientGroup.findMany({
        where: { userId },
        select: {
          id: true,
          staffId: true,
          title: true,
          offeringId: true,
          offering: { select: { title: true } },
          staff: { select: { id: true, name: true, avatar: true } },
          members: {
            select: { client: { select: { id: true, name: true, avatar: true } } },
            orderBy: { createdAt: "asc" }
          }
        },
        orderBy: { createdAt: "asc" }
      })
    ]);

    return [
      ...clientOfferings.map((clientOffering) => ({
        kind: "clientOffering" as const,
        id: clientOffering.id,
        offeringId: clientOffering.offering.id,
        title: clientOffering.offering.title,
        subtitle: clientOffering.client.name,
        members: [
          {
            id: clientOffering.client.id,
            name: clientOffering.client.name,
            avatar: clientOffering.client.avatar
          }
        ],
        assignedStaffId: clientOffering.staffId,
        assignedStaff: clientOffering.staff
          ? {
              id: clientOffering.staff.id,
              name: clientOffering.staff.name,
              avatar: clientOffering.staff.avatar
            }
          : null
      })),
      ...groups.map((group) => ({
        kind: "group" as const,
        id: group.id,
        offeringId: group.offeringId,
        title: group.offering?.title ?? group.title,
        subtitle: group.title,
        members: group.members.map((member) => ({
          id: member.client.id,
          name: member.client.name,
          avatar: member.client.avatar
        })),
        assignedStaffId: group.staffId,
        assignedStaff: group.staff
          ? {
              id: group.staff.id,
              name: group.staff.name,
              avatar: group.staff.avatar
            }
          : null
      }))
    ];
  }

  async assignTarget(
    userId: number,
    id: number,
    kind: StaffAssignmentKind,
    targetId: number
  ): Promise<StaffDetailDto> {
    await assertStaffOwnership(this.prisma, userId, id);

    if (kind === "clientOffering") {
      const clientOffering = await this.prisma.clientOffering.findFirst({
        where: { id: targetId, client: { userId } },
        select: { offering: { select: { type: true } } }
      });

      if (!clientOffering) {
        throw new NotFoundException("Assignment target not found");
      }

      if (clientOffering.offering.type !== OfferingType.Individual) {
        throw new BadRequestException("Group offerings are assigned at the group level");
      }

      await this.prisma.clientOffering.update({
        where: { id: targetId },
        data: { staffId: id }
      });
    } else {
      const group = await this.prisma.clientGroup.findFirst({
        where: { id: targetId, userId },
        select: { id: true }
      });

      if (!group) {
        throw new NotFoundException("Assignment target not found");
      }

      await this.prisma.clientGroup.update({
        where: { id: targetId },
        data: { staffId: id }
      });
    }

    await this.syncScheduledAppointmentsStaff(userId, kind, targetId, id);

    return this.findOne(userId, id);
  }

  async unassignTarget(
    userId: number,
    id: number,
    kind: StaffAssignmentKind,
    targetId: number
  ): Promise<StaffDetailDto> {
    await assertStaffOwnership(this.prisma, userId, id);

    if (kind === "clientOffering") {
      await this.prisma.clientOffering.updateMany({
        where: { id: targetId, staffId: id, client: { userId } },
        data: { staffId: null }
      });
    } else {
      await this.prisma.clientGroup.updateMany({
        where: { id: targetId, staffId: id, userId },
        data: { staffId: null }
      });
    }

    await this.syncScheduledAppointmentsStaff(userId, kind, targetId, null);

    return this.findOne(userId, id);
  }

  // Keep upcoming appointments in sync with the current assignment so the
  // calendar's staff display, filtering, and overlap checks stay coherent.
  // Past/completed appointments keep their historical staff snapshot.
  private async syncScheduledAppointmentsStaff(
    userId: number,
    kind: StaffAssignmentKind,
    targetId: number,
    staffId: number | null
  ): Promise<void> {
    const where: Prisma.AppointmentWhereInput =
      kind === "clientOffering"
        ? {
            userId,
            status: AppointmentStatus.Scheduled,
            type: AppointmentType.Individual,
            participants: { some: { clientOfferingId: targetId } }
          }
        : {
            userId,
            status: AppointmentStatus.Scheduled,
            groupId: targetId
          };

    await this.prisma.appointment.updateMany({ where, data: { staffId } });
  }

  async create(userId: number, dto: StaffCreateDto): Promise<StaffDetailDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        language: true,
        timeZone: true,
        appAccess: {
          select: {
            status: true,
            accessType: true,
            staffSeatLimit: true,
            endsAt: true
          }
        }
      }
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const access = getAppAccessState(user.appAccess);

    if (!access.hasTeamsAccess) {
      throw new BadRequestException("VerseUp Teams access is required");
    }

    const staffCount = await this.prisma.staff.count({ where: { userId } });

    if (staffCount >= access.staffSeatLimit) {
      throw new BadRequestException("Staff seat limit reached");
    }

    const staff = await this.prisma.staff.create({
      data: {
        userId,
        publicToken: generatePublicToken(),
        publicAccessCode: generatePublicAccessCode(),
        language: user.language,
        timeZone: user.timeZone,
        avatar: dto.avatar,
        name: dto.name,
        email: dto.email,
        telegram: dto.telegram,
        instagram: dto.instagram,
        whatsapp: dto.whatsapp,
        adminNote: dto.adminNote
      }
    });

    return this.findOne(userId, staff.id);
  }

  async update(userId: number, id: number, dto: StaffUpdateDto): Promise<StaffDetailDto> {
    await assertStaffOwnership(this.prisma, userId, id);

    await this.prisma.staff.update({
      where: { id },
      data: {
        ...(dto.avatar !== undefined ? { avatar: dto.avatar } : {}),
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.email !== undefined ? { email: dto.email } : {}),
        ...(dto.telegram !== undefined ? { telegram: dto.telegram } : {}),
        ...(dto.instagram !== undefined ? { instagram: dto.instagram } : {}),
        ...(dto.whatsapp !== undefined ? { whatsapp: dto.whatsapp } : {}),
        ...(dto.adminNote !== undefined ? { adminNote: dto.adminNote } : {})
      }
    });

    return this.findOne(userId, id);
  }

  async remove(userId: number, id: number): Promise<void> {
    await assertStaffOwnership(this.prisma, userId, id);

    await this.prisma.staff.delete({ where: { id } });
  }

  async findEarnings(userId: number, id: number): Promise<StaffEarningDto[]> {
    await assertStaffOwnership(this.prisma, userId, id);

    const earnings = await this.prisma.staffEarning.findMany({
      where: { staffId: id },
      orderBy: { createdAt: "desc" },
      include: earningContextInclude
    });

    return earnings.map((earning) => toStaffEarningDto(earning));
  }

  async createEarning(
    userId: number,
    id: number,
    dto: StaffEarningCreateDto
  ): Promise<StaffEarningDto[]> {
    await assertStaffOwnership(this.prisma, userId, id);

    const currency = await this.getUserCurrency(userId);

    await this.prisma.staffEarning.create({
      data: {
        staffId: id,
        clientOfferingId: null,
        paymentTransactionId: null,
        unitsCount: 0,
        amount: dto.amount,
        currency,
        note: dto.note
      }
    });

    return this.findEarnings(userId, id);
  }

  async markEarningsPaid(
    userId: number,
    id: number,
    earningIds: number[]
  ): Promise<StaffEarningDto[]> {
    await assertStaffOwnership(this.prisma, userId, id);

    const owned = await this.prisma.staffEarning.findMany({
      where: { id: { in: earningIds }, staffId: id },
      select: { id: true }
    });

    if (owned.length !== earningIds.length) {
      throw new NotFoundException("Some earnings were not found");
    }

    await this.prisma.staffEarning.updateMany({
      where: { id: { in: earningIds }, staffId: id, status: StaffEarningStatus.Accrued },
      data: { status: StaffEarningStatus.Paid, paidAt: new Date() }
    });

    return this.findEarnings(userId, id);
  }
}
