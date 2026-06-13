import type { GoogleIdentity } from "@verseup/core";
import type { Request } from "express";
import type { Prisma, Session } from "generated/prisma/client";

export type RequestCookies = Partial<Record<string, string>>;

export type AuthRequest = Request & {
  cookies?: RequestCookies;
};

export interface AuthSessionContext {
  ip: string | null;
  userAgent: string | null;
}

export type { GoogleIdentity };

export type SessionWithUser = Session & {
  user: Prisma.UserGetPayload<{ include: { appAccess: true } }>;
};
