import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException
} from "@nestjs/common";
import type { AuthenticatedRequest } from "../types/auth.types";
import { AppAccessService } from "../../modules/app-access/app-access.service";

@Injectable()
export class TeamsAppAccessGuard implements CanActivate {
  constructor(private readonly appAccessService: AppAccessService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException("Authenticated user is not attached to the request");
    }

    if (await this.appAccessService.userHasActiveTeamsAccess(user.id)) {
      return true;
    }

    throw new ForbiddenException("VerseUp Teams access is required");
  }
}
