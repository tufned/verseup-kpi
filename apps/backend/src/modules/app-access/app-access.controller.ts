import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { appAccessRequestDtoSchema, type AppAccessRequestDto } from "@verseup/core";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { AppAccessService } from "./app-access.service";

@Controller("app-access")
export class AppAccessController {
  constructor(private readonly appAccessService: AppAccessService) {}

  @Post("request")
  @UseGuards(JwtAuthGuard)
  requestManualReview(
    @CurrentUser() userId: number,
    @Body(new ZodValidationPipe(appAccessRequestDtoSchema)) body: AppAccessRequestDto
  ) {
    return this.appAccessService.requestManualReview(userId, body);
  }
}
