import type { OfferingDto } from "@verseup/core";
import { useEffect, useState } from "react";
import { fetchMyOfferings } from "../service/offering.service";

interface UseMyOfferingsResult {
  offerings: OfferingDto[];
  isLoading: boolean;
}

export function useMyOfferings(enabled: boolean): UseMyOfferingsResult {
  const [offerings, setOfferings] = useState<OfferingDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    setIsLoading(true);

    void fetchMyOfferings()
      .then((fetched) => {
        setOfferings(fetched);
      })
      .catch((error) => {
        console.error("Failed to load offerings", error);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [enabled]);

  return { offerings, isLoading };
}
