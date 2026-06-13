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
  vocabularyCardCreateDtoSchema,
  vocabularyCardUpdateDtoSchema,
  vocabularyGenerateRequestDtoSchema,
  vocabularySetCreateDtoSchema,
  vocabularySetLinkCreateDtoSchema,
  vocabularySetUpdateDtoSchema,
  type VocabularyCardCreateDto,
  type VocabularyCardUpdateDto,
  type VocabularyGenerateRequestDto,
  type VocabularySetCreateDto,
  type VocabularySetLinkCreateDto,
  type VocabularySetUpdateDto
} from "@verseup/core";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { AppAccessGuard } from "../../common/guards/app-access.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { VocabularyService } from "./vocabulary.service";

@Controller("vocabulary")
@UseGuards(JwtAuthGuard, AppAccessGuard)
export class VocabularyController {
  constructor(private readonly vocabularyService: VocabularyService) {}

  @Get("sets")
  list(@CurrentUser() userId: number) {
    return this.vocabularyService.findAll(userId);
  }

  @Get("sets/:id")
  getOne(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.vocabularyService.findOne(userId, id);
  }

  @Post("sets")
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() userId: number,
    @Body(new ZodValidationPipe(vocabularySetCreateDtoSchema)) dto: VocabularySetCreateDto
  ) {
    return this.vocabularyService.create(userId, dto);
  }

  @Post("sets/generate")
  @HttpCode(HttpStatus.OK)
  generate(
    @Body(new ZodValidationPipe(vocabularyGenerateRequestDtoSchema))
    dto: VocabularyGenerateRequestDto
  ) {
    return this.vocabularyService.generateFromText(dto);
  }

  @Patch("sets/:id")
  update(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(vocabularySetUpdateDtoSchema)) dto: VocabularySetUpdateDto
  ) {
    return this.vocabularyService.update(userId, id, dto);
  }

  @Delete("sets/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.vocabularyService.remove(userId, id);
  }

  @Post("sets/:id/cards")
  @HttpCode(HttpStatus.CREATED)
  addCard(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(vocabularyCardCreateDtoSchema)) dto: VocabularyCardCreateDto
  ) {
    return this.vocabularyService.addCard(userId, id, dto);
  }

  @Patch("cards/:cardId")
  updateCard(
    @CurrentUser() userId: number,
    @Param("cardId", ParseIntPipe) cardId: number,
    @Body(new ZodValidationPipe(vocabularyCardUpdateDtoSchema)) dto: VocabularyCardUpdateDto
  ) {
    return this.vocabularyService.updateCard(userId, cardId, dto);
  }

  @Delete("cards/:cardId")
  @HttpCode(HttpStatus.NO_CONTENT)
  removeCard(@CurrentUser() userId: number, @Param("cardId", ParseIntPipe) cardId: number) {
    return this.vocabularyService.removeCard(userId, cardId);
  }

  @Post("sets/:id/links")
  @HttpCode(HttpStatus.CREATED)
  linkAppointment(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(vocabularySetLinkCreateDtoSchema)) dto: VocabularySetLinkCreateDto
  ) {
    return this.vocabularyService.linkAppointment(userId, id, dto.appointmentId);
  }

  @Delete("sets/:id/links/:appointmentId")
  @HttpCode(HttpStatus.NO_CONTENT)
  unlinkAppointment(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Param("appointmentId", ParseIntPipe) appointmentId: number
  ) {
    return this.vocabularyService.unlinkAppointment(userId, id, appointmentId);
  }
}
