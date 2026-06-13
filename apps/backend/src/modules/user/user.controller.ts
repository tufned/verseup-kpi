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
  setupChecklistMarkDtoSchema,
  testimonialCreateDtoSchema,
  testimonialUpdateDtoSchema,
  userUpdateDtoSchema,
  type SetupChecklistMarkDto,
  type TestimonialCreateDto,
  type TestimonialUpdateDto,
  type UserUpdateDto
} from "@verseup/core";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AppAccessGuard } from "../../common/guards/app-access.guard";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { UserService } from "./user.service";

@Controller("user")
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get("me/profile")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  async getMyProfile(@CurrentUser() userId: number) {
    return this.userService.getMyProfile(userId);
  }

  @Patch("me/profile")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  async updateMyProfile(
    @CurrentUser() userId: number,
    @Body(new ZodValidationPipe(userUpdateDtoSchema)) body: UserUpdateDto
  ) {
    return this.userService.updateMyProfile(userId, body);
  }

  @Patch("me/onboarding/complete")
  @UseGuards(JwtAuthGuard)
  async completeMyOnboarding(@CurrentUser() userId: number) {
    return this.userService.completeMyOnboarding(userId);
  }

  @Get("me/setup-checklist")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  async getMySetupChecklist(@CurrentUser() userId: number) {
    return this.userService.getMySetupChecklist(userId);
  }

  @Patch("me/setup-checklist")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  async markMySetupChecklistAction(
    @CurrentUser() userId: number,
    @Body(new ZodValidationPipe(setupChecklistMarkDtoSchema)) body: SetupChecklistMarkDto
  ) {
    return this.userService.markMySetupChecklistAction(userId, body);
  }

  @Get("me/testimonials")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  async getMyTestimonials(@CurrentUser() userId: number) {
    return this.userService.getMyTestimonials(userId);
  }

  @Post("me/testimonials")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  async createMyTestimonial(
    @CurrentUser() userId: number,
    @Body(new ZodValidationPipe(testimonialCreateDtoSchema)) body: TestimonialCreateDto
  ) {
    return this.userService.createMyTestimonial(userId, body);
  }

  @Patch("me/testimonials/:id")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  async updateMyTestimonial(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) testimonialId: number,
    @Body(new ZodValidationPipe(testimonialUpdateDtoSchema)) body: TestimonialUpdateDto
  ) {
    return this.userService.updateMyTestimonial(userId, testimonialId, body);
  }

  @Delete("me/testimonials/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  async deleteMyTestimonial(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) testimonialId: number
  ): Promise<void> {
    await this.userService.deleteMyTestimonial(userId, testimonialId);
  }

  @Get("public/:publicSlug")
  async getPublicProfile(@Param("publicSlug") publicSlug: string) {
    return this.userService.getPublicProfile(publicSlug);
  }
}
