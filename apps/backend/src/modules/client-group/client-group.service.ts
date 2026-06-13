import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import {
  clientGroupCreateDtoSchema,
  clientGroupMapper,
  clientGroupUpdateDtoSchema,
  type ClientGroupCreateDto,
  type ClientGroupUpdateDto,
  type ClientGroupWithMembersDto
} from "@verseup/core";
import clientGroupMapperExtend, {
  clientGroupWithMembersInclude
} from "../../common/mappers/client-group.mapper";
import { PrismaService } from "../../prisma/prisma.service";
import {
  activateClientOffering,
  assertNoConflictingMembership,
  assertNotAlreadyMember,
  ensureClientOwnership,
  ensureGroupOffering,
  ensureGroupOwnership,
  resolveGroupOfferingId
} from "./client-group.helpers";
import { assertStaffOwnership } from "../staff/staff.helpers";

@Injectable()
export class ClientGroupService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: number): Promise<ClientGroupWithMembersDto[]> {
    const groups = await this.prisma.clientGroup.findMany({
      where: { userId },
      include: clientGroupWithMembersInclude,
      orderBy: { createdAt: "asc" }
    });

    return groups.map((group) => clientGroupMapperExtend.toWithMembersDTO(group));
  }

  async findOne(userId: number, id: number): Promise<ClientGroupWithMembersDto> {
    const group = await this.prisma.clientGroup.findFirst({
      where: { id, userId },
      include: clientGroupWithMembersInclude
    });

    if (!group) {
      throw new NotFoundException("Group not found");
    }

    return clientGroupMapperExtend.toWithMembersDTO(group);
  }

  async create(userId: number, dto: ClientGroupCreateDto): Promise<ClientGroupWithMembersDto> {
    const parsedDto = clientGroupCreateDtoSchema.parse(clientGroupMapper.toCreateDTO(dto));

    await ensureGroupOffering(this.prisma, userId, parsedDto.offeringId);

    if (parsedDto.staffId != null) {
      await assertStaffOwnership(this.prisma, userId, parsedDto.staffId);
    }

    const group = await this.prisma.clientGroup.create({
      data: {
        userId,
        ...parsedDto
      },
      include: clientGroupWithMembersInclude
    });

    return clientGroupMapperExtend.toWithMembersDTO(group);
  }

  async update(
    userId: number,
    id: number,
    dto: ClientGroupUpdateDto
  ): Promise<ClientGroupWithMembersDto> {
    const currentGroup = await ensureGroupOwnership(this.prisma, userId, id);
    const parsedDto = clientGroupUpdateDtoSchema.parse(clientGroupMapper.toUpdateDTO(dto));

    if (parsedDto.offeringId !== undefined && parsedDto.offeringId !== currentGroup.offeringId) {
      throw new ConflictException(
        "Group offering cannot be changed after creation. Create a new group instead."
      );
    }

    if (parsedDto.staffId != null) {
      await assertStaffOwnership(this.prisma, userId, parsedDto.staffId);
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { offeringId: _ignore, ...updatable } = parsedDto;
    const data: {
      title?: string;
      note?: string | null;
      links?: string[];
      staffId?: number | null;
    } = { ...updatable };

    const updated = await this.prisma.clientGroup.update({
      where: { id },
      data,
      include: clientGroupWithMembersInclude
    });

    return clientGroupMapperExtend.toWithMembersDTO(updated);
  }

  async remove(userId: number, id: number): Promise<void> {
    await ensureGroupOwnership(this.prisma, userId, id);

    await this.prisma.clientGroup.delete({ where: { id } });
  }

  async addMember(userId: number, groupId: number, clientId: number) {
    const offeringId = await resolveGroupOfferingId(this.prisma, userId, groupId);
    await ensureClientOwnership(this.prisma, userId, clientId);

    return this.prisma.$transaction(async (tx) => {
      await assertNotAlreadyMember(tx, groupId, clientId);
      await assertNoConflictingMembership(tx, clientId, offeringId);
      await activateClientOffering(tx, clientId, offeringId);

      return tx.clientGroupMember.create({
        data: { groupId, clientId }
      });
    });
  }

  async removeMember(userId: number, groupId: number, clientId: number): Promise<void> {
    await ensureGroupOwnership(this.prisma, userId, groupId);

    const membership = await this.prisma.clientGroupMember.findUnique({
      where: { groupId_clientId: { groupId, clientId } }
    });

    if (!membership) {
      throw new NotFoundException("Membership not found");
    }

    await this.prisma.clientGroupMember.delete({ where: { id: membership.id } });
  }
}
