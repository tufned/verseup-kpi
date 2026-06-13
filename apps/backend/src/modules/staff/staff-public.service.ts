import { createHash } from "node:crypto";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import {
  OfferingBillingMode,
  OfferingType,
  StaffEarningStatus,
  getAppAccessState,
  publicStaffClientCreateDtoSchema,
  publicStaffClientUpdateDtoSchema,
  publicStaffGroupCreateDtoSchema,
  publicStaffGroupUpdateDtoSchema,
  publicStaffUpdateDtoSchema,
  type ClientDetailDto,
  type ClientGroupWithMembersDto,
  type PublicStaffAccessCodeDto,
  type PublicStaffAccessDto,
  type PublicStaffClientCreateDto,
  type PublicStaffClientUpdateDto,
  type PublicStaffGroupCreateDto,
  type PublicStaffGroupUpdateDto,
  type PublicStaffDto,
  type PublicStaffPayrollDto,
  type PublicStaffUpdateDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import type { Request, Response } from "express";
import {
  DEFAULT_STAFF_CURRENCY,
  staffPublicInclude,
  toPublicStaffAccessDto,
  toPublicStaffDto,
  toStaffEarningDto,
  type StaffPublic
} from "../../common/mappers/staff.mapper";
import clientMapperExtend, {
  clientWithOfferingDetailsInclude,
  type ClientWithOfferingDetails
} from "../../common/mappers/client.mapper";
import clientGroupMapperExtend, {
  clientGroupWithMembersInclude,
  type ClientGroupWithMembers
} from "../../common/mappers/client-group.mapper";
import { PrismaService } from "../../prisma/prisma.service";
import {
  generatePublicAccessCode,
  generatePublicToken,
  resolvePublicTokenLookup,
  toPublicTokenSlug
} from "../../common/utils/generate-public-token";
import {
  activateClientOffering,
  assertNoConflictingMembership
} from "../client-group/client-group.helpers";

const STAFF_PUBLIC_ACCESS_COOKIE_NAME = "staff_public_access";
const STAFF_PUBLIC_ACCESS_COOKIE_MAX_AGE_MS = 20 * 365 * 24 * 60 * 60 * 1000;
const STAFF_PUBLIC_ACCESS_PAYLOAD_TYPE = "staff_public_access";

type StaffPublicAccessRequest = Request & {
  cookies?: Partial<Record<string, string>>;
};

interface StaffPublicAccessTokenPayload {
  type: typeof STAFF_PUBLIC_ACCESS_PAYLOAD_TYPE;
  staffId: number;
  codeHash: string;
}

@Injectable()
export class StaffPublicService {
  private readonly cookieDomain?: string;
  private readonly isProduction = process.env.NODE_ENV === "production";

  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService
  ) {
    this.cookieDomain = this.configService.get<string>("cookieDomain") ?? undefined;
  }

  async findPublicAccess(
    token: string,
    request: StaffPublicAccessRequest
  ): Promise<PublicStaffAccessDto> {
    const staff = await this.findPublicStaffRecord(token);

    if (!this.ownerHasStaffAccess(staff)) {
      return toPublicStaffAccessDto(null);
    }

    return toPublicStaffAccessDto(staff, this.hasValidPublicAccess(request, staff));
  }

  async verifyPublicAccessCode(
    token: string,
    dto: PublicStaffAccessCodeDto,
    response: Response
  ): Promise<PublicStaffDto> {
    const staff = await this.findPublicStaffRecord(token);

    if (!staff) {
      throw new NotFoundException("Staff not found");
    }

    if (!this.ownerHasStaffAccess(staff)) {
      throw new NotFoundException("Staff not found");
    }

    if (this.normalizeAccessCode(dto.accessCode) !== staff.publicAccessCode) {
      throw new UnauthorizedException("Invalid staff access code");
    }

    this.setPublicAccessCookie(response, staff, token);

    return toPublicStaffDto(staff);
  }

  async findPublicByToken(
    token: string,
    request: StaffPublicAccessRequest
  ): Promise<PublicStaffDto> {
    const staff = await this.assertPublicAccess(token, request);

    return toPublicStaffDto(staff);
  }

  async findPublicPayroll(
    token: string,
    request: StaffPublicAccessRequest
  ): Promise<PublicStaffPayrollDto> {
    const staff = await this.assertPublicAccess(token, request);

    const [earnings, user] = await Promise.all([
      this.prisma.staffEarning.findMany({
        where: { staffId: staff.id },
        orderBy: { createdAt: "desc" },
        include: {
          clientOffering: {
            select: {
              client: { select: { name: true } },
              offering: { select: { title: true } }
            }
          }
        }
      }),
      this.prisma.user.findUnique({
        where: { id: staff.userId },
        select: { currency: true }
      })
    ]);

    const currency = user?.currency ?? DEFAULT_STAFF_CURRENCY;
    let accruedAmount = 0;
    let paidAmount = 0;

    for (const earning of earnings) {
      if (earning.currency !== currency) {
        continue;
      }

      if (earning.status === StaffEarningStatus.Paid) {
        paidAmount += Number(earning.amount);
      } else {
        accruedAmount += Number(earning.amount);
      }
    }

    return {
      summary: { currency, accruedAmount, paidAmount },
      earnings: earnings.map((earning) => toStaffEarningDto(earning))
    };
  }

  async findPublicClientById(
    token: string,
    clientId: number,
    request: StaffPublicAccessRequest
  ): Promise<ClientDetailDto> {
    const staff = await this.assertPublicAccess(token, request);
    const client = await this.findStaffClientRecord(staff, clientId);

    if (!client) {
      throw new NotFoundException("Client not found");
    }

    return clientMapperExtend.toDetailDTO(client);
  }

  async updatePublicClientById(
    token: string,
    clientId: number,
    dto: PublicStaffClientUpdateDto,
    request: StaffPublicAccessRequest
  ): Promise<ClientDetailDto> {
    const staff = await this.assertPublicAccess(token, request);
    const existingClient = await this.prisma.client.findFirst({
      where: this.getStaffClientScopeWhere(staff, clientId),
      select: {
        id: true,
        email: true,
        clientIdentityId: true
      }
    });

    if (!existingClient) {
      throw new NotFoundException("Client not found");
    }

    const parsedDto = publicStaffClientUpdateDtoSchema.parse(dto);

    if (
      existingClient.clientIdentityId !== null &&
      parsedDto.email !== undefined &&
      parsedDto.email !== existingClient.email
    ) {
      throw new ConflictException("Unlink Google account before changing client email");
    }

    if (parsedDto.offerings !== undefined && parsedDto.groupSelections !== undefined) {
      const selectedOfferingIds = new Set(parsedDto.offerings);
      const hasDetachedGroupSelection = parsedDto.groupSelections.some(
        (selection) => !selectedOfferingIds.has(selection.offeringId)
      );

      if (hasDetachedGroupSelection) {
        throw new BadRequestException("Group selection service is not selected");
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.client.update({
        where: { id: existingClient.id },
        data: {
          ...(parsedDto.name !== undefined ? { name: parsedDto.name } : {}),
          ...(parsedDto.avatar !== undefined ? { avatar: parsedDto.avatar } : {}),
          ...(parsedDto.email !== undefined ? { email: parsedDto.email } : {}),
          ...(parsedDto.timeZone !== undefined ? { timeZone: parsedDto.timeZone } : {}),
          ...(parsedDto.note !== undefined ? { note: parsedDto.note } : {}),
          ...(parsedDto.publicNote !== undefined ? { publicNote: parsedDto.publicNote } : {}),
          ...(parsedDto.telegram !== undefined ? { telegram: parsedDto.telegram } : {}),
          ...(parsedDto.instagram !== undefined ? { instagram: parsedDto.instagram } : {}),
          ...(parsedDto.whatsapp !== undefined ? { whatsapp: parsedDto.whatsapp } : {}),
          ...(parsedDto.links !== undefined ? { links: this.normalizeLinks(parsedDto.links) } : {})
        }
      });

      if (parsedDto.offerings !== undefined) {
        await this.syncPublicStaffClientOfferings(
          tx,
          staff,
          existingClient.id,
          parsedDto.offerings
        );
      }

      if (parsedDto.groupSelections !== undefined) {
        await this.syncPublicStaffClientGroupSelections(
          tx,
          staff,
          existingClient.id,
          parsedDto.groupSelections
        );
      }
    });

    const updatedClient = await this.findStaffClientRecord(staff, existingClient.id);

    if (!updatedClient) {
      throw new NotFoundException("Client not found");
    }

    return clientMapperExtend.toDetailDTO(updatedClient);
  }

  async createPublicClient(
    token: string,
    dto: PublicStaffClientCreateDto,
    request: StaffPublicAccessRequest
  ): Promise<ClientDetailDto> {
    const staff = await this.assertPublicAccess(token, request);
    const parsedDto = publicStaffClientCreateDtoSchema.parse(dto);

    // A staff member may only add clients to individual services they already handle.
    const { individualOfferingIds } = this.getAllowedPublicStaffOfferings(staff);

    if (!individualOfferingIds.has(parsedDto.offeringId)) {
      throw new NotFoundException("Service not found");
    }

    const user = await this.prisma.user.findUnique({
      where: { id: staff.userId },
      select: { language: true, timeZone: true }
    });

    if (!user) {
      throw new NotFoundException("Owner not found");
    }

    const createdId = await this.prisma.$transaction(async (tx) => {
      const client = await tx.client.create({
        data: {
          userId: staff.userId,
          publicToken: generatePublicToken(),
          publicAccessCode: generatePublicAccessCode(),
          avatar: parsedDto.avatar,
          name: parsedDto.name.trim(),
          email: parsedDto.email,
          language: user.language,
          timeZone: user.timeZone
        }
      });

      await tx.clientOffering.create({
        data: {
          clientId: client.id,
          offeringId: parsedDto.offeringId,
          staffId: staff.id,
          balance: 0,
          isActive: true
        }
      });

      return client.id;
    });

    const createdClient = await this.findStaffClientRecord(staff, createdId);

    if (!createdClient) {
      throw new NotFoundException("Client not found");
    }

    return clientMapperExtend.toDetailDTO(createdClient);
  }

  async archivePublicClient(
    token: string,
    clientId: number,
    request: StaffPublicAccessRequest
  ): Promise<void> {
    const staff = await this.assertPublicAccess(token, request);
    const existingClient = await this.prisma.client.findFirst({
      where: this.getStaffClientScopeWhere(staff, clientId),
      select: { id: true }
    });

    if (!existingClient) {
      throw new NotFoundException("Client not found");
    }

    await this.prisma.client.update({
      where: { id: existingClient.id },
      data: { archivedAt: new Date() }
    });
  }

  async createPublicGroup(
    token: string,
    dto: PublicStaffGroupCreateDto,
    request: StaffPublicAccessRequest
  ): Promise<ClientGroupWithMembersDto> {
    const staff = await this.assertPublicAccess(token, request);
    const parsedDto = publicStaffGroupCreateDtoSchema.parse(dto);

    this.assertPublicStaffGroupOffering(staff, parsedDto.offeringId);

    const createdGroupId = await this.prisma.$transaction(async (tx) => {
      const group = await tx.clientGroup.create({
        data: {
          userId: staff.userId,
          staffId: staff.id,
          title: parsedDto.title.trim(),
          note: null,
          offeringId: parsedDto.offeringId,
          links: this.normalizeLinks(parsedDto.links)
        },
        select: { id: true }
      });

      await this.syncPublicStaffGroupMembers(
        tx,
        staff,
        group.id,
        parsedDto.offeringId,
        parsedDto.memberIds ?? []
      );

      return group.id;
    });

    const createdGroup = await this.findStaffGroupRecord(staff, createdGroupId);

    if (!createdGroup) {
      throw new NotFoundException("Group not found");
    }

    return clientGroupMapperExtend.toWithMembersDTO(createdGroup);
  }

  async findPublicGroupById(
    token: string,
    groupId: number,
    request: StaffPublicAccessRequest
  ): Promise<ClientGroupWithMembersDto> {
    const staff = await this.assertPublicAccess(token, request);
    const group = await this.findStaffGroupRecord(staff, groupId);

    if (!group) {
      throw new NotFoundException("Group not found");
    }

    return clientGroupMapperExtend.toWithMembersDTO(group);
  }

  async updatePublicGroupById(
    token: string,
    groupId: number,
    dto: PublicStaffGroupUpdateDto,
    request: StaffPublicAccessRequest
  ): Promise<ClientGroupWithMembersDto> {
    const staff = await this.assertPublicAccess(token, request);
    const existingGroup = await this.prisma.clientGroup.findFirst({
      where: this.getStaffGroupScopeWhere(staff, groupId),
      select: { id: true, offeringId: true }
    });

    if (!existingGroup) {
      throw new NotFoundException("Group not found");
    }

    const parsedDto = publicStaffGroupUpdateDtoSchema.parse(dto);
    const targetOfferingId = parsedDto.offeringId ?? existingGroup.offeringId;

    if (targetOfferingId === null) {
      throw new BadRequestException("Group is missing an offering");
    }

    if (parsedDto.offeringId !== undefined && parsedDto.offeringId !== existingGroup.offeringId) {
      throw new ConflictException(
        "Group offering cannot be changed after creation. Create a new group instead."
      );
    }

    if (parsedDto.offeringId !== undefined || parsedDto.memberIds !== undefined) {
      this.assertPublicStaffGroupOffering(staff, targetOfferingId);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.clientGroup.update({
        where: { id: existingGroup.id },
        data: {
          ...(parsedDto.title !== undefined ? { title: parsedDto.title.trim() } : {}),
          ...(parsedDto.note !== undefined ? { note: parsedDto.note } : {}),
          ...(parsedDto.links !== undefined ? { links: this.normalizeLinks(parsedDto.links) } : {})
        }
      });

      if (parsedDto.memberIds !== undefined) {
        await this.syncPublicStaffGroupMembers(
          tx,
          staff,
          existingGroup.id,
          targetOfferingId,
          parsedDto.memberIds
        );
      }
    });

    const updatedGroup = await this.findStaffGroupRecord(staff, existingGroup.id);

    if (!updatedGroup) {
      throw new NotFoundException("Group not found");
    }

    return clientGroupMapperExtend.toWithMembersDTO(updatedGroup);
  }

  async updatePublicByToken(
    token: string,
    dto: PublicStaffUpdateDto,
    request: StaffPublicAccessRequest
  ): Promise<PublicStaffDto> {
    const staff = await this.assertPublicAccess(token, request);
    const parsedDto = publicStaffUpdateDtoSchema.parse(dto);

    await this.prisma.staff.update({
      where: { id: staff.id },
      data: {
        ...(parsedDto.name !== undefined ? { name: parsedDto.name } : {}),
        ...(parsedDto.avatar !== undefined ? { avatar: parsedDto.avatar } : {}),
        ...(parsedDto.language !== undefined ? { language: parsedDto.language } : {}),
        ...(parsedDto.timeZone !== undefined ? { timeZone: parsedDto.timeZone } : {}),
        ...(parsedDto.workingHours !== undefined ? { workingHours: parsedDto.workingHours } : {}),
        ...(parsedDto.workingHourOverrides !== undefined
          ? { workingHourOverrides: parsedDto.workingHourOverrides }
          : {})
      }
    });

    const updatedStaff = await this.requirePublicStaffRecord(staff.id);

    return toPublicStaffDto(updatedStaff);
  }

  async unlinkPublicGoogleIdentity(
    token: string,
    request: StaffPublicAccessRequest
  ): Promise<PublicStaffDto> {
    const staff = await this.assertPublicAccess(token, request);

    await this.prisma.staff.update({
      where: { id: staff.id },
      data: { googleSub: null, googleEmail: null }
    });

    const updatedStaff = await this.requirePublicStaffRecord(staff.id);

    return toPublicStaffDto(updatedStaff);
  }

  async assertPublicAccess(token: string, request: StaffPublicAccessRequest): Promise<StaffPublic> {
    const staff = await this.findPublicStaffRecord(token);

    if (!staff) {
      throw new NotFoundException("Staff not found");
    }

    if (!this.ownerHasStaffAccess(staff)) {
      throw new NotFoundException("Staff not found");
    }

    if (!this.hasValidPublicAccess(request, staff)) {
      throw new UnauthorizedException("Staff access code is required");
    }

    return staff;
  }

  private getAllowedPublicStaffOfferings(staff: StaffPublic) {
    const individualOfferingIds = new Set<number>();
    const groupOfferingIds = new Set<number>();

    const collectOffering = (
      offering: {
        id: number;
        type: string;
        billingMode: string;
        isActive: boolean;
      } | null
    ) => {
      if (!offering?.isActive) {
        return;
      }

      if (offering.type === OfferingType.Individual) {
        individualOfferingIds.add(offering.id);
      }

      if (
        offering.type === OfferingType.Group &&
        offering.billingMode === OfferingBillingMode.Package
      ) {
        groupOfferingIds.add(offering.id);
      }
    };

    for (const clientOffering of staff.clientOfferings) {
      collectOffering(clientOffering.offering);
    }

    for (const group of staff.clientGroups) {
      collectOffering(group.offering);
    }

    return {
      individualOfferingIds,
      groupOfferingIds,
      allOfferingIds: new Set([...individualOfferingIds, ...groupOfferingIds])
    };
  }

  private assertPublicStaffGroupOffering(staff: StaffPublic, offeringId: number): void {
    const { groupOfferingIds } = this.getAllowedPublicStaffOfferings(staff);

    if (!groupOfferingIds.has(offeringId)) {
      throw new NotFoundException("Service not found");
    }
  }

  private assertAllowedOfferingIds(offeringIds: number[], allowedIds: Set<number>): number[] {
    const uniqueOfferingIds = [...new Set(offeringIds)];

    if (uniqueOfferingIds.some((offeringId) => !allowedIds.has(offeringId))) {
      throw new NotFoundException("Service not found");
    }

    if (uniqueOfferingIds.length === 0) {
      throw new BadRequestException("At least one service is required");
    }

    return uniqueOfferingIds;
  }

  private async syncPublicStaffClientOfferings(
    tx: Prisma.TransactionClient,
    staff: StaffPublic,
    clientId: number,
    offeringIds: number[]
  ): Promise<void> {
    const { individualOfferingIds, groupOfferingIds, allOfferingIds } =
      this.getAllowedPublicStaffOfferings(staff);
    const targetOfferingIds = this.assertAllowedOfferingIds(offeringIds, allOfferingIds);
    const targetOfferingIdSet = new Set(targetOfferingIds);
    const allAllowedOfferingIds = [...allOfferingIds];

    const current =
      allAllowedOfferingIds.length === 0
        ? []
        : await tx.clientOffering.findMany({
            where: {
              clientId,
              offeringId: { in: allAllowedOfferingIds }
            }
          });
    const currentByOfferingId = new Map(current.map((row) => [row.offeringId, row]));

    for (const offeringId of targetOfferingIds) {
      const existing = currentByOfferingId.get(offeringId);
      const isIndividualOffering = individualOfferingIds.has(offeringId);

      if (!existing) {
        await tx.clientOffering.create({
          data: {
            clientId,
            offeringId,
            staffId: isIndividualOffering ? staff.id : null,
            balance: 0,
            customCurrency: null,
            customPrice: null,
            customPackages: null,
            customSubscriptionPlans: Prisma.DbNull,
            customPaymentInstructions: null,
            isActive: true
          }
        });
        continue;
      }

      if (isIndividualOffering && existing.staffId !== null && existing.staffId !== staff.id) {
        throw new ConflictException("Service is assigned to another staff member");
      }

      await tx.clientOffering.update({
        where: { id: existing.id },
        data: {
          isActive: true,
          ...(isIndividualOffering ? { staffId: staff.id } : {})
        }
      });
    }

    const staffGroupOfferingIdsForClient = new Set<number>();
    if (groupOfferingIds.size > 0) {
      const memberships = await tx.clientGroupMember.findMany({
        where: {
          clientId,
          group: {
            userId: staff.userId,
            staffId: staff.id,
            offeringId: { in: [...groupOfferingIds] }
          }
        },
        select: { group: { select: { offeringId: true } } }
      });

      for (const membership of memberships) {
        if (membership.group.offeringId !== null) {
          staffGroupOfferingIdsForClient.add(membership.group.offeringId);
        }
      }
    }

    const toRemove = current.filter(
      (row) =>
        row.isActive &&
        !targetOfferingIdSet.has(row.offeringId) &&
        (row.staffId === staff.id || staffGroupOfferingIdsForClient.has(row.offeringId))
    );
    const toRemoveIds = toRemove.map((row) => row.id);
    const removedOfferingIds = toRemove.map((row) => row.offeringId);

    if (toRemoveIds.length > 0) {
      await tx.appointment.deleteMany({
        where: {
          participants: {
            some: { clientOfferingId: { in: toRemoveIds } },
            every: { clientOfferingId: { in: toRemoveIds } }
          }
        }
      });
    }

    for (const row of toRemove) {
      await tx.clientOffering.delete({ where: { id: row.id } });
    }

    if (removedOfferingIds.length > 0) {
      await tx.clientGroupMember.deleteMany({
        where: {
          clientId,
          group: {
            userId: staff.userId,
            staffId: staff.id,
            offeringId: { in: removedOfferingIds }
          }
        }
      });
    }
  }

  private async syncPublicStaffClientGroupSelections(
    tx: Prisma.TransactionClient,
    staff: StaffPublic,
    clientId: number,
    selections: NonNullable<PublicStaffClientUpdateDto["groupSelections"]>
  ): Promise<void> {
    const { groupOfferingIds } = this.getAllowedPublicStaffOfferings(staff);
    const selectionByOfferingId = new Map<number, (typeof selections)[number]>();

    for (const selection of selections) {
      selectionByOfferingId.set(selection.offeringId, selection);
    }

    const normalizedSelections = [...selectionByOfferingId.values()];
    for (const selection of normalizedSelections) {
      if (!groupOfferingIds.has(selection.offeringId)) {
        throw new NotFoundException("Group not found");
      }
    }

    const selectedOfferingIds = normalizedSelections.map((selection) => selection.offeringId);
    const current =
      selectedOfferingIds.length === 0
        ? []
        : await tx.clientGroupMember.findMany({
            where: {
              clientId,
              group: {
                userId: staff.userId,
                staffId: staff.id,
                offeringId: { in: selectedOfferingIds }
              }
            },
            select: {
              id: true,
              groupId: true,
              group: { select: { id: true, offeringId: true } }
            }
          });
    const currentGroupIdByOfferingId = new Map(
      current.flatMap((membership) =>
        membership.group.offeringId === null
          ? []
          : [[membership.group.offeringId, membership.groupId] as const]
      )
    );
    const desiredGroupIdByOfferingId = new Map(
      normalizedSelections.map((selection) => [selection.offeringId, selection.groupId] as const)
    );
    const membershipsToRemove = current.filter(
      (membership) =>
        membership.group.offeringId !== null &&
        desiredGroupIdByOfferingId.get(membership.group.offeringId) !== membership.groupId
    );

    if (membershipsToRemove.length > 0) {
      await tx.clientGroupMember.deleteMany({
        where: { id: { in: membershipsToRemove.map((membership) => membership.id) } }
      });
    }

    for (const selection of normalizedSelections) {
      if (selection.groupId === null) {
        continue;
      }

      if (currentGroupIdByOfferingId.get(selection.offeringId) === selection.groupId) {
        continue;
      }

      const targetGroup = await tx.clientGroup.findFirst({
        where: {
          id: selection.groupId,
          userId: staff.userId,
          staffId: staff.id,
          offeringId: selection.offeringId
        },
        select: { id: true }
      });

      if (!targetGroup) {
        throw new NotFoundException("Group not found");
      }

      await assertNoConflictingMembership(tx, clientId, selection.offeringId);
      await activateClientOffering(tx, clientId, selection.offeringId);
      await tx.clientGroupMember.create({
        data: { groupId: targetGroup.id, clientId }
      });
    }
  }

  private async syncPublicStaffGroupMembers(
    tx: Prisma.TransactionClient,
    staff: StaffPublic,
    groupId: number,
    offeringId: number,
    memberIds: number[]
  ): Promise<void> {
    const targetMemberIds = [...new Set(memberIds)];
    await this.assertPublicStaffClientsInScope(tx, staff, targetMemberIds);

    const currentMembers = await tx.clientGroupMember.findMany({
      where: { groupId },
      select: { id: true, clientId: true }
    });
    const currentMemberIdSet = new Set(currentMembers.map((member) => member.clientId));
    const targetMemberIdSet = new Set(targetMemberIds);
    const membershipsToRemove = currentMembers.filter(
      (member) => !targetMemberIdSet.has(member.clientId)
    );
    const memberIdsToAdd = targetMemberIds.filter((memberId) => !currentMemberIdSet.has(memberId));

    if (membershipsToRemove.length > 0) {
      await tx.clientGroupMember.deleteMany({
        where: { id: { in: membershipsToRemove.map((membership) => membership.id) } }
      });
    }

    for (const memberId of memberIdsToAdd) {
      await assertNoConflictingMembership(tx, memberId, offeringId);
      await activateClientOffering(tx, memberId, offeringId);
      await tx.clientGroupMember.create({
        data: { groupId, clientId: memberId }
      });
    }
  }

  private async assertPublicStaffClientsInScope(
    tx: Prisma.TransactionClient,
    staff: StaffPublic,
    clientIds: number[]
  ): Promise<void> {
    if (clientIds.length === 0) {
      return;
    }

    const count = await tx.client.count({
      where: {
        id: { in: clientIds },
        userId: staff.userId,
        OR: [
          {
            clientOfferings: {
              some: {
                staffId: staff.id,
                isActive: true
              }
            }
          },
          {
            groupMemberships: {
              some: {
                group: {
                  userId: staff.userId,
                  staffId: staff.id
                }
              }
            }
          }
        ]
      }
    });

    if (count !== clientIds.length) {
      throw new NotFoundException("Client not found");
    }
  }

  private normalizeLinks(links: string[]): string[] {
    return [...new Set(links.map((link) => link.trim()).filter(Boolean))];
  }

  private async findPublicStaffRecord(token: string): Promise<StaffPublic | null> {
    const lookupTokens = [...new Set([resolvePublicTokenLookup(token), token])];

    return this.prisma.staff.findFirst({
      where: {
        publicToken: {
          in: lookupTokens
        }
      },
      include: staffPublicInclude
    });
  }

  private ownerHasStaffAccess(staff: StaffPublic | null): boolean {
    return staff ? getAppAccessState(staff.user.appAccess).hasTeamsAccess : false;
  }

  private getStaffClientScopeWhere(staff: StaffPublic, clientId: number) {
    return {
      id: clientId,
      userId: staff.userId,
      archivedAt: null,
      OR: [
        {
          clientOfferings: {
            some: {
              staffId: staff.id,
              isActive: true
            }
          }
        },
        {
          groupMemberships: {
            some: {
              group: {
                userId: staff.userId,
                staffId: staff.id
              }
            }
          }
        }
      ]
    };
  }

  private getStaffGroupScopeWhere(staff: StaffPublic, groupId: number) {
    return {
      id: groupId,
      userId: staff.userId,
      staffId: staff.id
    };
  }

  private async findStaffClientRecord(
    staff: StaffPublic,
    clientId: number
  ): Promise<ClientWithOfferingDetails | null> {
    return this.prisma.client.findFirst({
      where: this.getStaffClientScopeWhere(staff, clientId),
      include: {
        ...clientWithOfferingDetailsInclude,
        clientOfferings: {
          ...clientWithOfferingDetailsInclude.clientOfferings,
          where: {
            isActive: true,
            OR: [
              {
                staffId: staff.id
              },
              {
                offering: {
                  clientGroups: {
                    some: {
                      userId: staff.userId,
                      staffId: staff.id,
                      members: {
                        some: {
                          clientId
                        }
                      }
                    }
                  }
                }
              }
            ]
          }
        }
      }
    });
  }

  private async findStaffGroupRecord(
    staff: StaffPublic,
    groupId: number
  ): Promise<ClientGroupWithMembers | null> {
    return this.prisma.clientGroup.findFirst({
      where: this.getStaffGroupScopeWhere(staff, groupId),
      include: clientGroupWithMembersInclude
    });
  }

  private async requirePublicStaffRecord(id: number): Promise<StaffPublic> {
    const staff = await this.prisma.staff.findUnique({
      where: { id },
      include: staffPublicInclude
    });

    if (!staff) {
      throw new NotFoundException("Staff not found");
    }

    return staff;
  }

  private hasValidPublicAccess(
    request: StaffPublicAccessRequest,
    staff: StaffPublic | null
  ): boolean {
    const token = request.cookies?.[STAFF_PUBLIC_ACCESS_COOKIE_NAME];

    if (!token || !staff) {
      return false;
    }

    try {
      const payload = this.jwtService.verify<StaffPublicAccessTokenPayload>(token);

      return (
        payload.type === STAFF_PUBLIC_ACCESS_PAYLOAD_TYPE &&
        payload.staffId === staff.id &&
        payload.codeHash === this.hashAccessCode(staff.publicAccessCode)
      );
    } catch {
      return false;
    }
  }

  private setPublicAccessCookie(
    response: Response,
    staff: StaffPublic,
    requestToken: string
  ): void {
    const cookieValue = this.jwtService.sign({
      type: STAFF_PUBLIC_ACCESS_PAYLOAD_TYPE,
      staffId: staff.id,
      codeHash: this.hashAccessCode(staff.publicAccessCode)
    } satisfies StaffPublicAccessTokenPayload);
    const canonicalCookiePath = this.getPublicAccessCookiePath(
      toPublicTokenSlug(staff.publicToken)
    );

    this.writePublicAccessCookie(response, cookieValue, canonicalCookiePath);

    const requestCookiePath = this.getPublicAccessCookiePath(requestToken);
    if (requestCookiePath !== canonicalCookiePath) {
      this.writePublicAccessCookie(response, cookieValue, requestCookiePath);
    }
  }

  private writePublicAccessCookie(response: Response, value: string, path: string): void {
    response.cookie(STAFF_PUBLIC_ACCESS_COOKIE_NAME, value, {
      httpOnly: true,
      sameSite: "lax",
      secure: this.isProduction,
      path,
      maxAge: STAFF_PUBLIC_ACCESS_COOKIE_MAX_AGE_MS,
      ...(this.cookieDomain ? { domain: this.cookieDomain } : {})
    });
  }

  private getPublicAccessCookiePath(token: string): string {
    return `/api/staff/public/${encodeURIComponent(token)}`;
  }

  private normalizeAccessCode(value: string): string {
    return value.trim().toUpperCase();
  }

  private hashAccessCode(value: string): string {
    return createHash("sha256").update(this.normalizeAccessCode(value)).digest("hex");
  }
}
