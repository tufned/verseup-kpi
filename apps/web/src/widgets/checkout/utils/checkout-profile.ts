import type { OfferingDto } from "@verseup/core";
import type { PublicProfileResponse } from "~/entities/user/types/user.types";

export function findCheckoutOffering(
  profile: PublicProfileResponse | null | undefined,
  offeringId: string
): OfferingDto | null {
  return profile?.offerings.find((item) => item.id === Number(offeringId)) ?? null;
}
