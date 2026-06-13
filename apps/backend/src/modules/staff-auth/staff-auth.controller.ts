import { Controller, Get, Query, Req, Res } from "@nestjs/common";
import type { Response } from "express";
import type { AuthRequest } from "../auth/auth.types";
import { StaffGoogleLinkService } from "./services/staff-google-link.service";

@Controller("auth/staff")
export class StaffAuthController {
  constructor(private readonly staffGoogleLinkService: StaffGoogleLinkService) {}

  @Get("google")
  async redirectStaffToGoogle(
    @Req() request: AuthRequest,
    @Res() response: Response,
    @Query("staffToken") staffToken?: string,
    @Query("locale") locale?: string,
    @Query("returnTo") returnTo?: string
  ): Promise<void> {
    await this.staffGoogleLinkService.redirectStaffToGoogle(request, response, {
      staffToken,
      locale,
      returnTo
    });
  }

  @Get("google/callback")
  async handleStaffGoogleCallback(
    @Req() request: AuthRequest,
    @Res() response: Response
  ): Promise<void> {
    await this.staffGoogleLinkService.handleStaffGoogleCallback(request, response);
  }
}
