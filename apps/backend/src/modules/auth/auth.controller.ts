import { Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from "@nestjs/common";
import type { Response } from "express";
import { AuthService } from "./services/auth.service";
import type { AuthRequest } from "./auth.types";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get("google")
  async redirectToGoogle(@Req() request: AuthRequest, @Res() response: Response): Promise<void> {
    await this.authService.redirectToGoogle(request, response);
  }

  @Get("google/callback")
  async handleGoogleCallback(
    @Req() request: AuthRequest,
    @Res() response: Response
  ): Promise<void> {
    await this.authService.handleGoogleCallback(request, response);
  }

  @Post("refresh")
  async refreshSession(
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response
  ) {
    return this.authService.refreshSession(request, response);
  }

  @Get("me")
  async getAuthMe(@Req() request: AuthRequest) {
    return this.authService.getAuthMe(request);
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response
  ): Promise<void> {
    await this.authService.logout(request, response);
  }
}
