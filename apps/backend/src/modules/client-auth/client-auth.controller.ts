import { Controller, Get, Query, Req, Res } from "@nestjs/common";
import type { Response } from "express";
import type { AuthRequest } from "../auth/auth.types";
import { ClientGoogleLinkService } from "./services/client-google-link.service";

@Controller("auth/client")
export class ClientAuthController {
  constructor(private readonly clientGoogleLinkService: ClientGoogleLinkService) {}

  @Get("google")
  async redirectClientToGoogle(
    @Req() request: AuthRequest,
    @Res() response: Response,
    @Query("clientToken") clientToken?: string,
    @Query("locale") locale?: string,
    @Query("returnTo") returnTo?: string
  ): Promise<void> {
    await this.clientGoogleLinkService.redirectClientToGoogle(request, response, {
      clientToken,
      locale,
      returnTo
    });
  }

  @Get("google/callback")
  async handleClientGoogleCallback(
    @Req() request: AuthRequest,
    @Res() response: Response
  ): Promise<void> {
    await this.clientGoogleLinkService.handleClientGoogleCallback(request, response);
  }
}
