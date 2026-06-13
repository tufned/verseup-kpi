import type { AppointmentDto } from "@verseup/core";
import { create } from "zustand";

interface AppointmentsState {
  appointments: AppointmentDto[];
  loading: boolean;
  setAppointments: (appointments: AppointmentDto[]) => void;
  setLoading: (loading: boolean) => void;
  addAppointment: (appointment: AppointmentDto) => void;
  updateAppointment: (appointment: AppointmentDto) => void;
  removeAppointment: (id: number) => void;
}

function sortAppointments(appointments: AppointmentDto[]): AppointmentDto[] {
  return [...appointments].sort((a, b) => {
    const startsAtDiff = new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();

    return startsAtDiff === 0 ? a.id - b.id : startsAtDiff;
  });
}

export const useAppointmentsStore = create<AppointmentsState>((set) => ({
  appointments: [],
  loading: false,
  setAppointments: (appointments) => set({ appointments: sortAppointments(appointments) }),
  setLoading: (loading) => set({ loading }),
  addAppointment: (appointment) =>
    set((state) => ({ appointments: sortAppointments([...state.appointments, appointment]) })),
  updateAppointment: (appointment) =>
    set((state) => ({
      appointments: sortAppointments(
        state.appointments.map((a) => (a.id === appointment.id ? appointment : a))
      )
    })),
  removeAppointment: (id) =>
    set((state) => ({ appointments: state.appointments.filter((a) => a.id !== id) }))
}));
