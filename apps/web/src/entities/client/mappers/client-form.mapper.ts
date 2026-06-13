import type { ClientCreateDto, ClientDetailDto, ClientDto, ClientUpdateDto } from "@verseup/core";
import { resolveTimeZone } from "~/shared/lib/time-zone";
import type { ClientFormValues } from "../types/client.types";

function normalize(v: string | null | undefined): string | null {
  return v && v.trim() !== "" ? v.trim() : null;
}

const clientFormMapper = {
  toFormValues(client?: ClientDto | null, _detail?: ClientDetailDto | null): ClientFormValues {
    return {
      avatar: client?.avatar ?? null,
      name: client?.name ?? "",
      email: client?.email ?? "",
      timeZone: resolveTimeZone(client?.timeZone),
      telegram: client?.telegram ?? "",
      instagram: client?.instagram ?? "",
      whatsapp: client?.whatsapp ?? "",
      offerings: client?.offerings ?? []
    };
  },

  toCreateDto(values: ClientFormValues): ClientCreateDto {
    return {
      name: values.name.trim(),
      email: normalize(values.email),
      timeZone: values.timeZone,
      telegram: normalize(values.telegram),
      instagram: normalize(values.instagram),
      whatsapp: normalize(values.whatsapp),
      links: [],
      offerings: values.offerings.map((offeringId) => ({ offeringId })),
      avatar: values.avatar,
      note: null,
      publicNote: null
    };
  },

  toUpdateDto(values: ClientFormValues): ClientUpdateDto {
    return {
      name: values.name.trim(),
      email: normalize(values.email),
      timeZone: values.timeZone,
      telegram: normalize(values.telegram),
      instagram: normalize(values.instagram),
      whatsapp: normalize(values.whatsapp),
      avatar: values.avatar,
      offerings: values.offerings.map((offeringId) => ({ offeringId }))
    };
  }
};

export default clientFormMapper;
