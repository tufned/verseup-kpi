import clientMapper from "./client.mapper.js";
import type { ClientDto } from "../validation/client.schema.js";
import type {
  ClientGroupCreateDto,
  ClientGroupDto,
  ClientGroupStaffDto,
  ClientGroupUpdateDto,
  ClientGroupWithMembersDto
} from "../validation/client-group.schema.js";

type ClientGroupWithMembersSource = ClientGroupDto & {
  members: ClientDto[];
  staff?: ClientGroupStaffDto | null;
};

function normalizeOptionalText(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const normalizedValue = value.trim();

  return normalizedValue.length > 0 ? normalizedValue : null;
}

function normalizeLinks(links: string[]): string[] {
  return [...new Set(links.map((link) => link.trim()).filter(Boolean))];
}

const clientGroupMapper = {
  toDTO(data: ClientGroupDto): ClientGroupDto {
    return {
      id: data.id,
      userId: data.userId,
      staffId: data.staffId,
      title: data.title,
      note: data.note,
      offeringId: data.offeringId,
      links: normalizeLinks(data.links),
      createdAt: data.createdAt,
      updatedAt: data.updatedAt
    };
  },

  toCreateDTO(data: ClientGroupCreateDto): ClientGroupCreateDto {
    return {
      title: data.title.trim(),
      note: normalizeOptionalText(data.note),
      offeringId: data.offeringId,
      staffId: data.staffId ?? null,
      links: normalizeLinks(data.links)
    };
  },

  toUpdateDTO(data: ClientGroupUpdateDto): ClientGroupUpdateDto {
    const dto = {} as ClientGroupUpdateDto;

    if (data.title !== undefined) {
      dto.title = data.title.trim();
    }

    if (data.note !== undefined) {
      dto.note = normalizeOptionalText(data.note);
    }

    if (data.offeringId !== undefined) {
      dto.offeringId = data.offeringId;
    }

    if (data.staffId !== undefined) {
      dto.staffId = data.staffId;
    }

    if (data.links !== undefined) {
      dto.links = normalizeLinks(data.links);
    }

    return dto;
  },

  toWithMembersDTO(data: ClientGroupWithMembersSource): ClientGroupWithMembersDto {
    return {
      id: data.id,
      userId: data.userId,
      staffId: data.staffId,
      title: data.title,
      note: data.note,
      offeringId: data.offeringId,
      links: normalizeLinks(data.links),
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
      members: data.members.map((member) => clientMapper.toDTO(member)),
      staff: data.staff ?? null
    };
  }
};

export default clientGroupMapper;
