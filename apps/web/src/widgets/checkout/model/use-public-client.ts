import type { PublicClientCheckoutDto } from "@verseup/core";
import { useEffect, useState } from "react";
import { fetchPublicClientCheckout } from "~/entities/client";

export interface PublicClientState {
  clientData: PublicClientCheckoutDto | null;
  isLoadingClient: boolean;
}

export function usePublicClient(
  clientToken: string | undefined,
  initialClientData?: PublicClientCheckoutDto | null
): PublicClientState {
  const [clientData, setClientData] = useState<PublicClientCheckoutDto | null>(
    initialClientData ?? null
  );
  const [isLoadingClient, setIsLoadingClient] = useState(
    Boolean(clientToken && !initialClientData)
  );

  useEffect(() => {
    if (!clientToken) {
      setClientData(null);
      setIsLoadingClient(false);
      return;
    }

    if (initialClientData) {
      setClientData(initialClientData);
      setIsLoadingClient(false);
      return;
    }

    let cancelled = false;
    setIsLoadingClient(true);

    fetchPublicClientCheckout(clientToken)
      .then((data) => {
        if (!cancelled) setClientData(data);
      })
      .catch(() => {
        if (!cancelled) setClientData(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingClient(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clientToken, initialClientData]);

  return { clientData, isLoadingClient };
}
