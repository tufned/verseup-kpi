import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req
} from "@nestjs/common";
import {
  vocabularyProgressUpdateDtoSchema,
  vocabularyQuizQuerySchema,
  type StudentVocabularyDto,
  type VocabularyProgressUpdateDto,
  type VocabularyQuizDto,
  type VocabularyQuizQuery
} from "@verseup/core";
import type { Request } from "express";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { ClientService } from "../client/client.service";
import { VocabularyService } from "./vocabulary.service";

@Controller("clients/public/:token")
export class VocabularyPublicController {
  constructor(
    private readonly vocabularyService: VocabularyService,
    private readonly clientService: ClientService
  ) {}

  @Get("vocabulary")
  async getVocabulary(
    @Param("token") token: string,
    @Req() request: Request
  ): Promise<StudentVocabularyDto> {
    const client = await this.clientService.assertPublicAccess(token, request);
    return this.vocabularyService.getStudentVocabulary(client);
  }

  @Get("appointments/:appointmentId/vocabulary")
  async getAppointmentVocabulary(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Req() request: Request
  ): Promise<StudentVocabularyDto> {
    const client = await this.clientService.assertPublicAccess(token, request);
    return this.vocabularyService.getStudentVocabulary(client, { appointmentId });
  }

  @Post("vocabulary/progress")
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateProgress(
    @Param("token") token: string,
    @Body(new ZodValidationPipe(vocabularyProgressUpdateDtoSchema))
    dto: VocabularyProgressUpdateDto,
    @Req() request: Request
  ): Promise<void> {
    const client = await this.clientService.assertPublicAccess(token, request);
    await this.vocabularyService.updateProgress(client, dto);
  }

  @Get("vocabulary/quiz")
  async getQuiz(
    @Param("token") token: string,
    @Query(new ZodValidationPipe(vocabularyQuizQuerySchema)) query: VocabularyQuizQuery,
    @Req() request: Request
  ): Promise<VocabularyQuizDto> {
    const client = await this.clientService.assertPublicAccess(token, request);
    return this.vocabularyService.generateQuiz(client, query);
  }
}
