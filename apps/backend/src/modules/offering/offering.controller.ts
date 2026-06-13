import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards
} from "@nestjs/common";
import {
  offeringCreateDtoSchema,
  offeringUpdateDtoSchema,
  type OfferingCreateDto,
  type OfferingUpdateDto
} from "@verseup/core";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AppAccessGuard } from "../../common/guards/app-access.guard";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { OfferingService } from "./offering.service";

@Controller("offering")
@UseGuards(JwtAuthGuard, AppAccessGuard)
export class OfferingController {
  constructor(private readonly offeringService: OfferingService) {}

  @Get("me")
  async getMyOfferings(@CurrentUser() userId: number) {
    return this.offeringService.getMyOfferings(userId);
  }

  @Post()
  async createOffering(
    @CurrentUser() userId: number,
    @Body(new ZodValidationPipe(offeringCreateDtoSchema)) body: OfferingCreateDto
  ) {
    return this.offeringService.createOffering(userId, body);
  }

  @Patch(":id")
  async updateOffering(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) offeringId: number,
    @Body(new ZodValidationPipe(offeringUpdateDtoSchema)) body: OfferingUpdateDto
  ) {
    return this.offeringService.updateOffering(userId, offeringId, body);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteOffering(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) offeringId: number
  ): Promise<void> {
    await this.offeringService.deleteOffering(userId, offeringId);
  }
}
