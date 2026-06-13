import type { AuthMeDto, AuthRefreshDto } from "@verseup/core";
import { create } from "zustand";
import { isUnauthorizedError } from "~/shared/lib/http-errors";
import { fetchAuthMe, logoutSession, refreshSession } from "../service/session.service";

export type SessionStatus = "anonymous" | "authenticated";

interface SessionStoreState {
  accessToken: string | null;
  user: AuthMeDto["user"] | null;
  session: AuthMeDto["session"] | null;
  status: SessionStatus;
  isBootstrapping: boolean;
  isRefreshing: boolean;
  hydrateFromSsr: (authMe: AuthMeDto) => void;
  refreshAccessToken: () => Promise<AuthRefreshDto | null>;
  loadMe: () => Promise<AuthMeDto | null>;
  bootstrap: () => Promise<boolean>;
  logout: () => Promise<void>;
  updateUser: (patch: Partial<AuthMeDto["user"]>) => void;
  clearSession: () => void;
}

const initialSessionState = {
  accessToken: null,
  user: null,
  session: null,
  status: "anonymous" as SessionStatus,
  isBootstrapping: false,
  isRefreshing: false
};

let refreshPromise: Promise<AuthRefreshDto | null> | null = null;
let bootstrapPromise: Promise<boolean> | null = null;

function hasHydratedSession(state: SessionStoreState): boolean {
  return state.user !== null && state.session !== null;
}

export const useSessionStore = create<SessionStoreState>((set, get) => ({
  ...initialSessionState,

  hydrateFromSsr: (authMe) => {
    set((state) => ({
      accessToken: state.session?.id === authMe.session.id ? state.accessToken : null,
      user: authMe.user,
      session: authMe.session,
      status: "authenticated"
    }));
  },

  clearSession: () => {
    set({ ...initialSessionState });
  },

  updateUser: (patch) => {
    set((state) => ({
      user: state.user
        ? {
            ...state.user,
            ...patch
          }
        : state.user
    }));
  },

  refreshAccessToken: async () => {
    if (refreshPromise) {
      return refreshPromise;
    }

    set({ isRefreshing: true });

    refreshPromise = (async () => {
      try {
        const authRefresh = await refreshSession();

        set((state) => ({
          accessToken: authRefresh.accessToken,
          status: state.user && state.session ? "authenticated" : state.status
        }));

        return authRefresh;
      } catch (error) {
        if (isUnauthorizedError(error)) {
          get().clearSession();
          return null;
        }

        throw error;
      } finally {
        set({ isRefreshing: false });
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  },

  loadMe: async () => {
    try {
      const authMe = await fetchAuthMe();

      set({
        user: authMe.user,
        session: authMe.session,
        status: "authenticated"
      });

      return authMe;
    } catch (error) {
      if (isUnauthorizedError(error)) {
        get().clearSession();
        return null;
      }

      throw error;
    }
  },

  bootstrap: async () => {
    if (bootstrapPromise) {
      return bootstrapPromise;
    }

    if (get().accessToken && hasHydratedSession(get())) {
      return true;
    }

    set({ isBootstrapping: true });

    bootstrapPromise = (async () => {
      try {
        if (!get().accessToken) {
          const authRefresh = await get().refreshAccessToken();

          if (!authRefresh) {
            return false;
          }
        }

        if (hasHydratedSession(get())) {
          return true;
        }

        const authMe = await get().loadMe();

        return authMe !== null;
      } finally {
        set({ isBootstrapping: false });
        bootstrapPromise = null;
      }
    })();

    return bootstrapPromise;
  },

  logout: async () => {
    try {
      await logoutSession();
    } catch (error) {
      if (!isUnauthorizedError(error)) {
        throw error;
      }
    }

    get().clearSession();
  }
}));
