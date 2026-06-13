import type { PublicStaffDto } from "@verseup/core";
import { create } from "zustand";

interface PublicStaffStoreState {
  staff: PublicStaffDto | null;
  setStaff: (staff: PublicStaffDto | null) => void;
  clearStaff: () => void;
}

export const usePublicStaffStore = create<PublicStaffStoreState>((set) => ({
  staff: null,
  setStaff: (staff) => set({ staff }),
  clearStaff: () => set({ staff: null })
}));
