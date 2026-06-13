import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { feedbackCreateDtoSchema, type FeedbackCreateDto } from "./feedback.schema";
import { FeedbackService } from "./feedback.service";

@Controller("feedback")
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async submitFeedback(
    @CurrentUser() userId: number,
    @Body(new ZodValidationPipe(feedbackCreateDtoSchema)) body: FeedbackCreateDto
  ): Promise<void> {
    await this.feedbackService.sendFeedback(userId, body.message);
  }
}
