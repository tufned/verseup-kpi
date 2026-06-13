import { ExecutionContext, UnauthorizedException, createParamDecorator } from "@nestjs/common";
import type { AuthenticatedRequest } from "../types/auth.types";

export const CurrentUser = createParamDecorator((_: unknown, context: ExecutionContext): number => {
  const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
  const user = request.user;

  if (!user) {
    throw new UnauthorizedException("Authenticated user is not attached to the request");
  }

  return user.id;
});
