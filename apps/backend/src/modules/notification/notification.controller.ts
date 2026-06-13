import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UseGuards
} from "@nestjs/common";
import { type InboxItemDto } from "@verseup/core";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AppAccessGuard } from "../../common/guards/app-access.guard";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { NotificationService } from "./notification.service";

@Controller("notifications")
@UseGuards(JwtAuthGuard, AppAccessGuard)
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get("inbox")
  getInbox(@CurrentUser() userId: number): Promise<InboxItemDto[]> {
    return this.notificationService.getInbox(userId);
  }

  @Post(":id/read")
  @HttpCode(HttpStatus.NO_CONTENT)
  markRead(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) notificationId: number
  ): Promise<void> {
    return this.notificationService.markRead(userId, notificationId);
  }
}
