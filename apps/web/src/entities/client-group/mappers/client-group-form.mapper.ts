import type {
  ClientGroupCreateDto,
  ClientGroupUpdateDto,
  ClientGroupWithMembersDto
} from "@verseup/core";
import type { ClientGroupFormValues } from "../types/client-group.types";

function toLinkFormValues(links: string[] | undefined): ClientGroupFormValues["links"] {
  return links?.map((link) => ({ url: link })) ?? [];
}

function normalizeLinks(links: ClientGroupFormValues["links"]): string[] {
  return [...new Set(links.map((link) => link.url.trim()).filter((link) => link.length > 0))];
}

const clientGroupFormMapper = {
  toFormValues(group?: ClientGroupWithMembersDto | null): ClientGroupFormValues {
    return {
      title: group?.title ?? "",
      offeringId: group?.offeringId ?? null,
      links: toLinkFormValues(group?.links)
    };
  },

  toCreateDto(values: ClientGroupFormValues): ClientGroupCreateDto {
    return {
      title: values.title.trim(),
      note: null,
      offeringId: values.offeringId ?? 0,
      links: normalizeLinks(values.links)
    };
  },

  toUpdateDto(values: ClientGroupFormValues): ClientGroupUpdateDto {
    return {
      title: values.title.trim(),
      offeringId: values.offeringId ?? undefined,
      links: normalizeLinks(values.links)
    };
  }
};

export default clientGroupFormMapper;
