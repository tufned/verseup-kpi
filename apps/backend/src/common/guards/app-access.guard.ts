import {
  CanActivate,
  ExecutionContext,
  HttpException,
  Injectable,
  UnauthorizedException
} from "@nestjs/common";
import type { AuthenticatedRequest } from "../types/auth.types";
import { AppAccessService } from "../../modules/app-access/app-access.service";
import {
  APP_ACCESS_PAYMENT_REQUIRED_STATUS,
  APP_ACCESS_REQUIRED_ERROR_CODE
} from "../../modules/app-access/app-access.constants";

@Injectable()
export class AppAccessGuard implements CanActivate {
  constructor(private readonly appAccessService: AppAccessService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException("Authenticated user is not attached to the request");
    }

    if (await this.appAccessService.userHasAppAccess(user.id)) {
      return true;
    }

    throw new HttpException(
      {
        statusCode: APP_ACCESS_PAYMENT_REQUIRED_STATUS,
        error: "Payment Required",
        code: APP_ACCESS_REQUIRED_ERROR_CODE,
        message: "App access is required"
      },
      APP_ACCESS_PAYMENT_REQUIRED_STATUS
    );
  }
}
