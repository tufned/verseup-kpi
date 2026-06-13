import type { PublicClientDto } from "@verseup/core";
import { create } from "zustand";

interface PublicClientStoreState {
  client: PublicClientDto | null;
  setClient: (client: PublicClientDto | null) => void;
  clearClient: () => void;
}

export const usePublicClientStore = create<PublicClientStoreState>((set) => ({
  client: null,
  setClient: (client) => set({ client }),
  clearClient: () => set({ client: null })
}));
