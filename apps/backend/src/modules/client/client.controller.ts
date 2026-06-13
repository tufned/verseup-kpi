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
  Query,
  Req,
  Res,
  UseGuards
} from "@nestjs/common";
import {
  appointmentCancelDtoSchema,
  appointmentRescheduleDtoSchema,
  type AppointmentAvailabilityBlockDto,
  type AppointmentCancelDto,
  type AppointmentDto,
  type AppointmentRescheduleDto,
  type AppointmentRescheduleResultDto,
  type ClientBalanceHistoryItemDto,
  clientCreateDtoSchema,
  publicClientAccessCodeDtoSchema,
  publicOfferingClientRequestDtoSchema,
  publicClientUpdateDtoSchema,
  clientUpdateDtoSchema,
  type ClientCreateDto,
  type PublicClientAccessCodeDto,
  type PublicClientAccessDto,
  type PublicClientCheckoutDto,
  type PublicOfferingClientRequestDto,
  type PublicOfferingClientRequestResultDto,
  type PublicClientUpdateDto,
  type ClientUpdateDto,
  type ClientDto
} from "@verseup/core";
import type { Request, Response } from "express";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { ClientService } from "./client.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AppointmentService } from "../appointment/appointment.service";
import { AppAccessGuard } from "../../common/guards/app-access.guard";
import {
  appointmentAvailabilityQuerySchema,
  type AppointmentAvailabilityQuery
} from "../appointment/dto/appointment-availability.query";

@Controller("clients")
export class ClientController {
  constructor(
    private readonly clientService: ClientService,
    private readonly appointmentService: AppointmentService
  ) {}

  @Get("public/:token")
  getPublicByToken(@Param("token") token: string, @Req() request: Request) {
    return this.clientService.findPublicByToken(token, request);
  }

  @Get("public/:token/access")
  getPublicAccess(
    @Param("token") token: string,
    @Req() request: Request
  ): Promise<PublicClientAccessDto> {
    return this.clientService.findPublicAccess(token, request);
  }

  @Post("public/:token/access")
  verifyPublicAccessCode(
    @Param("token") token: string,
    @Body(new ZodValidationPipe(publicClientAccessCodeDtoSchema)) dto: PublicClientAccessCodeDto,
    @Res({ passthrough: true }) response: Response
  ) {
    return this.clientService.verifyPublicAccessCode(token, dto, response);
  }

  @Get("public/:token/checkout")
  getPublicCheckout(@Param("token") token: string): Promise<PublicClientCheckoutDto> {
    return this.clientService.findPublicCheckout(token);
  }

  @Post("public-profile/:publicSlug/requests")
  @HttpCode(HttpStatus.CREATED)
  createPublicProfileRequest(
    @Param("publicSlug") publicSlug: string,
    @Body(new ZodValidationPipe(publicOfferingClientRequestDtoSchema))
    dto: PublicOfferingClientRequestDto
  ): Promise<PublicOfferingClientRequestResultDto> {
    return this.clientService.createFromPublicProfile(publicSlug, dto);
  }

  @Post("public-profile/:publicSlug/offerings/:offeringId/requests")
  @HttpCode(HttpStatus.CREATED)
  createPublicProfileOfferingRequest(
    @Param("publicSlug") publicSlug: string,
    @Param("offeringId", ParseIntPipe) offeringId: number,
    @Body(new ZodValidationPipe(publicOfferingClientRequestDtoSchema))
    dto: PublicOfferingClientRequestDto
  ): Promise<PublicOfferingClientRequestResultDto> {
    return this.clientService.createFromPublicProfileOffering(publicSlug, offeringId, dto);
  }

  @Patch("public/:token")
  updatePublicByToken(
    @Param("token") token: string,
    @Body(new ZodValidationPipe(publicClientUpdateDtoSchema)) dto: PublicClientUpdateDto,
    @Req() request: Request
  ) {
    return this.clientService.updatePublicByToken(token, dto, request);
  }

  @Get("public/:token/balance-transactions")
  getPublicBalanceHistory(
    @Param("token") token: string,
    @Req() request: Request
  ): Promise<ClientBalanceHistoryItemDto[]> {
    return this.clientService.findPublicBalanceHistory(token, request);
  }

  @Get("public/:token/appointments")
  async getPublicAppointments(
    @Param("token") token: string,
    @Req() request: Request
  ): Promise<AppointmentDto[]> {
    await this.clientService.assertPublicAccess(token, request);
    return this.appointmentService.listForPublicClient(token);
  }

  @Get("public/:token/appointments/:appointmentId")
  async getPublicAppointment(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Req() request: Request
  ): Promise<AppointmentDto> {
    await this.clientService.assertPublicAccess(token, request);
    return this.appointmentService.findForPublicClient(token, appointmentId);
  }

  @Post("public/:token/appointments/:appointmentId/cancel")
  async cancelPublicAppointment(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Body(new ZodValidationPipe(appointmentCancelDtoSchema)) body: AppointmentCancelDto,
    @Req() request: Request
  ): Promise<AppointmentDto> {
    await this.clientService.assertPublicAccess(token, request);
    return this.appointmentService.cancelForPublicClient(token, appointmentId, body);
  }

  @Get("public/:token/appointments/:appointmentId/availability")
  async getPublicAppointmentAvailability(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Query(new ZodValidationPipe(appointmentAvailabilityQuerySchema))
    query: AppointmentAvailabilityQuery,
    @Req() request: Request
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    await this.clientService.assertPublicAccess(token, request);
    return this.appointmentService.listAvailabilityForPublicClient(token, appointmentId, query);
  }

  @Get("public/:token/client-offerings/:clientOfferingId/availability")
  async getPublicClientOfferingAppointmentAvailability(
    @Param("token") token: string,
    @Param("clientOfferingId", ParseIntPipe) clientOfferingId: number,
    @Query(new ZodValidationPipe(appointmentAvailabilityQuerySchema))
    query: AppointmentAvailabilityQuery,
    @Req() request: Request
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    await this.clientService.assertPublicAccess(token, request);
    return this.appointmentService.listAvailabilityForPublicClientOffering(
      token,
      clientOfferingId,
      query
    );
  }

  @Post("public/:token/client-offerings/:clientOfferingId/appointments")
  async createPublicClientOfferingAppointment(
    @Param("token") token: string,
    @Param("clientOfferingId", ParseIntPipe) clientOfferingId: number,
    @Body(new ZodValidationPipe(appointmentRescheduleDtoSchema)) dto: AppointmentRescheduleDto,
    @Req() request: Request
  ): Promise<AppointmentDto> {
    await this.clientService.assertPublicAccess(token, request);
    return this.appointmentService.createForPublicClient(token, clientOfferingId, dto);
  }

  @Post("public/:token/appointments/:appointmentId/reschedule")
  async reschedulePublicAppointment(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Body(new ZodValidationPipe(appointmentRescheduleDtoSchema)) dto: AppointmentRescheduleDto,
    @Req() request: Request
  ): Promise<AppointmentRescheduleResultDto> {
    await this.clientService.assertPublicAccess(token, request);
    return this.appointmentService.rescheduleForPublicClient(token, appointmentId, dto);
  }

  @Post("public/:token/unlink-google")
  unlinkPublicGoogle(@Param("token") token: string, @Req() request: Request) {
    return this.clientService.unlinkPublicGoogleIdentity(token, request);
  }

  @Get()
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  list(@CurrentUser() userId: number): Promise<ClientDto[]> {
    return this.clientService.findAll(userId);
  }

  @Get("archived")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  listArchived(@CurrentUser() userId: number): Promise<ClientDto[]> {
    return this.clientService.findArchived(userId);
  }

  @Get(":id/balance-transactions")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  getBalanceHistory(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number
  ): Promise<ClientBalanceHistoryItemDto[]> {
    return this.clientService.findBalanceHistory(userId, id);
  }

  @Get(":id")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  getOne(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.clientService.findOne(userId, id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() userId: number,
    @Body(new ZodValidationPipe(clientCreateDtoSchema)) dto: ClientCreateDto
  ) {
    return this.clientService.create(userId, dto);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  update(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(clientUpdateDtoSchema)) dto: ClientUpdateDto
  ) {
    return this.clientService.update(userId, id, dto);
  }

  @Post(":id/archive")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  archive(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.clientService.archive(userId, id);
  }

  @Post(":id/restore")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  restore(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.clientService.restore(userId, id);
  }

  @Post(":id/unlink-google")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  unlinkGoogle(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.clientService.unlinkGoogleIdentity(userId, id);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.clientService.remove(userId, id);
  }
}
