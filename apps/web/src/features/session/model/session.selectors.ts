import type { SessionStatus } from "./session.store";
import { useSessionStore } from "./session.store";

type SessionStore = ReturnType<(typeof useSessionStore)["getState"]>;

export const selectSessionUser = (state: SessionStore) => state.user;
export const selectSessionSession = (state: SessionStore) => state.session;
export const selectSessionStatus = (state: SessionStore): SessionStatus => state.status;
export const selectSessionAccessToken = (state: SessionStore) => state.accessToken;
export const selectIsSessionBootstrapping = (state: SessionStore) => state.isBootstrapping;
export const selectIsSessionRefreshing = (state: SessionStore) => state.isRefreshing;
export const selectIsAuthenticated = (state: SessionStore) =>
  state.status === "authenticated" && state.user !== null && state.session !== null;
