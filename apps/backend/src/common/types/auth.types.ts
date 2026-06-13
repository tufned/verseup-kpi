import type { Request } from "express";

export interface AuthenticatedUser {
  id: number;
  sessionId: number;
}

export type AuthenticatedRequest = Request & {
  user?: AuthenticatedUser;
};
