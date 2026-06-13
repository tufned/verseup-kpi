import type {
  ClientCreateDto,
  ClientDto,
  ClientUpdateDto,
  PublicClientUpdateDto
} from "../validation/client.schema.js";

function normalizeOptionalText(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const normalizedValue = value.trim();

  return normalizedValue.length > 0 ? normalizedValue : null;
}

function normalizeOfferings(offerings: number[]): number[] {
  return [...new Set(offerings)].sort((left, right) => left - right);
}

function normalizeOfferingInputs(
  offerings: ClientCreateDto["offerings"]
): ClientCreateDto["offerings"] {
  const seen = new Map<number, ClientCreateDto["offerings"][number]>();
  for (const item of offerings) {
    const normalized: ClientCreateDto["offerings"][number] = { offeringId: item.offeringId };

    if ("staffId" in item) {
      normalized.staffId = item.staffId;
    }

    seen.set(item.offeringId, normalized);
  }
  return [...seen.values()].sort((a, b) => a.offeringId - b.offeringId);
}

function normalizeLinks(links: string[]): string[] {
  return [...new Set(links.map((link) => link.trim()).filter(Boolean))];
}

const clientMapper = {
  toDTO(data: ClientDto): ClientDto {
    return {
      id: data.id,
      userId: data.userId,
      publicToken: data.publicToken,
      publicAccessCode: data.publicAccessCode,
      isGoogleLinked: data.isGoogleLinked,
      avatar: data.avatar,
      name: data.name,
      email: data.email,
      language: data.language,
      timeZone: data.timeZone,
      note: data.note,
      publicNote: data.publicNote,
      telegram: data.telegram,
      instagram: data.instagram,
      whatsapp: data.whatsapp,
      links: normalizeLinks(data.links),
      offerings: normalizeOfferings(data.offerings),
      archivedAt: data.archivedAt,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt
    };
  },

  toCreateDTO(data: ClientCreateDto): ClientCreateDto {
    const dto: ClientCreateDto = {
      avatar: normalizeOptionalText(data.avatar),
      name: data.name.trim(),
      email:
        data.email === null ? null : (normalizeOptionalText(data.email)?.toLowerCase() ?? null),
      note: normalizeOptionalText(data.note),
      publicNote: normalizeOptionalText(data.publicNote),
      telegram: normalizeOptionalText(data.telegram),
      instagram: normalizeOptionalText(data.instagram),
      whatsapp: normalizeOptionalText(data.whatsapp),
      links: normalizeLinks(data.links),
      offerings: normalizeOfferingInputs(data.offerings)
    };

    if (data.language !== undefined) {
      dto.language = data.language;
    }

    if (data.timeZone !== undefined) {
      dto.timeZone = data.timeZone.trim();
    }

    return dto;
  },

  toUpdateDTO(data: ClientUpdateDto): ClientUpdateDto {
    const dto = {} as ClientUpdateDto;

    if (data.avatar !== undefined) {
      dto.avatar = normalizeOptionalText(data.avatar);
    }

    if (data.name !== undefined) {
      dto.name = data.name.trim();
    }

    if (data.email !== undefined) {
      dto.email =
        data.email === null ? null : (normalizeOptionalText(data.email)?.toLowerCase() ?? null);
    }

    if (data.language !== undefined) {
      dto.language = data.language;
    }

    if (data.timeZone !== undefined) {
      dto.timeZone = data.timeZone.trim();
    }

    if (data.note !== undefined) {
      dto.note = normalizeOptionalText(data.note);
    }

    if (data.publicNote !== undefined) {
      dto.publicNote = normalizeOptionalText(data.publicNote);
    }

    if (data.telegram !== undefined) {
      dto.telegram = normalizeOptionalText(data.telegram);
    }

    if (data.instagram !== undefined) {
      dto.instagram = normalizeOptionalText(data.instagram);
    }

    if (data.whatsapp !== undefined) {
      dto.whatsapp = normalizeOptionalText(data.whatsapp);
    }

    if (data.links !== undefined) {
      dto.links = normalizeLinks(data.links);
    }

    if (data.offerings !== undefined) {
      dto.offerings = normalizeOfferingInputs(data.offerings);
    }

    return dto;
  },

  toPublicUpdateDTO(data: PublicClientUpdateDto): PublicClientUpdateDto {
    const dto = {} as PublicClientUpdateDto;

    if (data.language !== undefined) {
      dto.language = data.language;
    }

    if (data.timeZone !== undefined) {
      dto.timeZone = data.timeZone.trim();
    }

    return dto;
  }
};

export default clientMapper;
