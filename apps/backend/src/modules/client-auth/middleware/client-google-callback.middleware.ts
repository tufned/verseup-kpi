import { Injectable, type NestMiddleware } from "@nestjs/common";
import type { NextFunction, Response } from "express";
import type { AuthRequest } from "../../auth/auth.types";
import { ClientGoogleLinkService } from "../services/client-google-link.service";

@Injectable()
export class ClientGoogleCallbackMiddleware implements NestMiddleware {
  constructor(private readonly clientGoogleLinkService: ClientGoogleLinkService) {}

  async use(request: AuthRequest, response: Response, next: NextFunction): Promise<void> {
    if (!this.clientGoogleLinkService.hasPendingClientGoogleAuth(request)) {
      next();
      return;
    }

    await this.clientGoogleLinkService.handleClientGoogleCallback(request, response);
  }
}
