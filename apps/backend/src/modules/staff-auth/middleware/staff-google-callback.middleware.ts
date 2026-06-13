import { Injectable, type NestMiddleware } from "@nestjs/common";
import type { NextFunction, Response } from "express";
import type { AuthRequest } from "../../auth/auth.types";
import { StaffGoogleLinkService } from "../services/staff-google-link.service";

@Injectable()
export class StaffGoogleCallbackMiddleware implements NestMiddleware {
  constructor(private readonly staffGoogleLinkService: StaffGoogleLinkService) {}

  async use(request: AuthRequest, response: Response, next: NextFunction): Promise<void> {
    if (!this.staffGoogleLinkService.hasPendingStaffGoogleAuth(request)) {
      next();
      return;
    }

    await this.staffGoogleLinkService.handleStaffGoogleCallback(request, response);
  }
}
