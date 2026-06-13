import type { ClientDto, ClientGroupWithMembersDto } from "@verseup/core";
import { create } from "zustand";
import { fetchMyClients } from "../service/client.service";
import { fetchMyGroups } from "~/entities/client-group/service/client-group.service";

interface ClientsStoreState {
  clients: ClientDto[];
  groups: ClientGroupWithMembersDto[];
  isLoadingClients: boolean;
  isLoadingGroups: boolean;
  loadClients: () => Promise<void>;
  loadGroups: () => Promise<void>;
  addClient: (client: ClientDto) => void;
  updateClient: (client: ClientDto) => void;
  removeClient: (clientId: number) => void;
  addGroup: (group: ClientGroupWithMembersDto) => void;
  updateGroup: (group: ClientGroupWithMembersDto) => void;
  removeGroup: (groupId: number) => void;
}

export const useClientsStore = create<ClientsStoreState>((set) => ({
  clients: [],
  groups: [],
  isLoadingClients: false,
  isLoadingGroups: false,

  loadClients: async () => {
    set({ isLoadingClients: true });
    try {
      const clients = await fetchMyClients();
      set({ clients });
    } finally {
      set({ isLoadingClients: false });
    }
  },

  loadGroups: async () => {
    set({ isLoadingGroups: true });
    try {
      const groups = await fetchMyGroups();
      set({ groups });
    } finally {
      set({ isLoadingGroups: false });
    }
  },

  addClient: (client) => set((state) => ({ clients: [...state.clients, client] })),

  updateClient: (updated) =>
    set((state) => ({
      clients: state.clients.map((c) => (c.id === updated.id ? updated : c)),
      groups: state.groups.map((g) => ({
        ...g,
        members: g.members.map((m) => (m.id === updated.id ? updated : m))
      }))
    })),

  removeClient: (clientId) =>
    set((state) => ({
      clients: state.clients.filter((client) => client.id !== clientId),
      groups: state.groups.map((group) => ({
        ...group,
        members: group.members.filter((member) => member.id !== clientId)
      }))
    })),

  addGroup: (group) => set((state) => ({ groups: [...state.groups, group] })),

  updateGroup: (updated) =>
    set((state) => ({
      groups: state.groups.map((g) => (g.id === updated.id ? updated : g))
    })),

  removeGroup: (groupId) =>
    set((state) => ({
      groups: state.groups.filter((g) => g.id !== groupId)
    }))
}));
