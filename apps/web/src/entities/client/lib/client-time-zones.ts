import type { PublicClientDto } from "@verseup/core";
import { resolveTimeZone } from "~/shared/lib/time-zone";

type PublicClientTimeZoneSource = Pick<PublicClientDto, "timeZone" | "tutor">;

export function getPublicClientTimeZones(client: PublicClientTimeZoneSource): {
  displayTimeZone: string;
  tutorTimeZone: string;
} {
  return {
    displayTimeZone: resolveTimeZone(client.timeZone),
    tutorTimeZone: resolveTimeZone(client.tutor.timeZone)
  };
}
