import type { StaffListItemDto } from "@verseup/core";
import { create } from "zustand";
import { fetchMyStaff } from "../service/staff.service";

interface StaffStoreState {
  staff: StaffListItemDto[];
  isLoadingStaff: boolean;
  loadStaff: () => Promise<void>;
  removeStaff: (staffId: number) => void;
}

export const useStaffStore = create<StaffStoreState>((set) => ({
  staff: [],
  isLoadingStaff: false,

  loadStaff: async () => {
    set({ isLoadingStaff: true });
    try {
      const staff = await fetchMyStaff();
      set({ staff });
    } finally {
      set({ isLoadingStaff: false });
    }
  },

  removeStaff: (staffId) =>
    set((state) => ({ staff: state.staff.filter((member) => member.id !== staffId) }))
}));
