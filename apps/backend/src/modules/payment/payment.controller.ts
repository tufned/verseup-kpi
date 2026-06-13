import { Body, Controller, Get, Param, ParseIntPipe, Post, UseGuards } from "@nestjs/common";
import {
  paymentConfirmationRequestDtoSchema,
  type PaymentConfirmationRequestDto
} from "@verseup/core";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AppAccessGuard } from "../../common/guards/app-access.guard";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { PaymentService } from "./payment.service";

@Controller("payments")
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post("public/:clientToken/offerings/:offeringId/confirm")
  submitPublicConfirmation(
    @Param("clientToken") clientToken: string,
    @Param("offeringId", ParseIntPipe) offeringId: number,
    @Body(new ZodValidationPipe(paymentConfirmationRequestDtoSchema))
    body: PaymentConfirmationRequestDto
  ) {
    return this.paymentService.submitPublicConfirmation(clientToken, offeringId, body);
  }

  @Get("inbox")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  getInbox(@CurrentUser() userId: number) {
    return this.paymentService.getInbox(userId);
  }

  @Post(":id/approve")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  approvePayment(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.paymentService.approvePayment(userId, id);
  }

  @Post(":id/decline")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  declinePayment(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.paymentService.declinePayment(userId, id);
  }
}
