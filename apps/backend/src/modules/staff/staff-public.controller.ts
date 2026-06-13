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
  Res
} from "@nestjs/common";
import {
  appointmentCancelDtoSchema,
  appointmentCreateDtoSchema,
  appointmentRescheduleDtoSchema,
  appointmentSeriesCreateDtoSchema,
  appointmentUpdateDtoSchema,
  publicStaffAccessCodeDtoSchema,
  publicStaffClientCreateDtoSchema,
  publicStaffClientUpdateDtoSchema,
  publicStaffGroupCreateDtoSchema,
  publicStaffGroupUpdateDtoSchema,
  publicStaffUpdateDtoSchema,
  type AppointmentAvailabilityBlockDto,
  type AppointmentCancelDto,
  type AppointmentCreateDto,
  type AppointmentDto,
  type AppointmentRescheduleDto,
  type AppointmentRescheduleResultDto,
  type AppointmentSeriesCreateDto,
  type AppointmentSeriesCreateResultDto,
  type AppointmentUndoChargeResultDto,
  type AppointmentUpdateDto,
  type ClientDetailDto,
  type ClientGroupWithMembersDto,
  type InboxItemDto,
  type PublicStaffAccessCodeDto,
  type PublicStaffAccessDto,
  type PublicStaffClientCreateDto,
  type PublicStaffClientUpdateDto,
  type PublicStaffGroupCreateDto,
  type PublicStaffGroupUpdateDto,
  type PublicStaffDto,
  type PublicStaffPayrollDto,
  type PublicStaffUpdateDto
} from "@verseup/core";
import type { Request, Response } from "express";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { AppointmentService } from "../appointment/appointment.service";
import { NotificationService } from "../notification/notification.service";
import {
  appointmentAvailabilityQuerySchema,
  type AppointmentAvailabilityQuery
} from "../appointment/dto/appointment-availability.query";
import { StaffPublicService } from "./staff-public.service";
import { StaffPublicAppointmentService } from "./staff-public-appointment.service";

@Controller("staff/public")
export class StaffPublicController {
  constructor(
    private readonly staffPublicService: StaffPublicService,
    private readonly appointmentService: AppointmentService,
    private readonly staffPublicAppointmentService: StaffPublicAppointmentService,
    private readonly notificationService: NotificationService
  ) {}

  @Get(":token/access")
  getPublicAccess(
    @Param("token") token: string,
    @Req() request: Request
  ): Promise<PublicStaffAccessDto> {
    return this.staffPublicService.findPublicAccess(token, request);
  }

  @Post(":token/access")
  verifyPublicAccessCode(
    @Param("token") token: string,
    @Body(new ZodValidationPipe(publicStaffAccessCodeDtoSchema)) dto: PublicStaffAccessCodeDto,
    @Res({ passthrough: true }) response: Response
  ): Promise<PublicStaffDto> {
    return this.staffPublicService.verifyPublicAccessCode(token, dto, response);
  }

  @Get(":token")
  getPublicByToken(
    @Param("token") token: string,
    @Req() request: Request
  ): Promise<PublicStaffDto> {
    return this.staffPublicService.findPublicByToken(token, request);
  }

  @Get(":token/payroll")
  getPublicPayroll(
    @Param("token") token: string,
    @Req() request: Request
  ): Promise<PublicStaffPayrollDto> {
    return this.staffPublicService.findPublicPayroll(token, request);
  }

  @Get(":token/inbox")
  async getPublicInbox(
    @Param("token") token: string,
    @Req() request: Request
  ): Promise<InboxItemDto[]> {
    const staff = await this.staffPublicService.assertPublicAccess(token, request);

    return this.notificationService.getStaffInbox(staff.userId, staff.id);
  }

  @Post(":token/notifications/:notificationId/read")
  @HttpCode(HttpStatus.NO_CONTENT)
  async markPublicNotificationRead(
    @Param("token") token: string,
    @Param("notificationId", ParseIntPipe) notificationId: number,
    @Req() request: Request
  ): Promise<void> {
    const staff = await this.staffPublicService.assertPublicAccess(token, request);

    await this.notificationService.markStaffRead(staff.userId, staff.id, notificationId);
  }

  @Patch(":token")
  updatePublicByToken(
    @Param("token") token: string,
    @Body(new ZodValidationPipe(publicStaffUpdateDtoSchema)) dto: PublicStaffUpdateDto,
    @Req() request: Request
  ): Promise<PublicStaffDto> {
    return this.staffPublicService.updatePublicByToken(token, dto, request);
  }

  @Post(":token/unlink-google")
  unlinkPublicGoogle(
    @Param("token") token: string,
    @Req() request: Request
  ): Promise<PublicStaffDto> {
    return this.staffPublicService.unlinkPublicGoogleIdentity(token, request);
  }

  @Post(":token/clients")
  @HttpCode(HttpStatus.CREATED)
  createPublicClient(
    @Param("token") token: string,
    @Body(new ZodValidationPipe(publicStaffClientCreateDtoSchema))
    dto: PublicStaffClientCreateDto,
    @Req() request: Request
  ): Promise<ClientDetailDto> {
    return this.staffPublicService.createPublicClient(token, dto, request);
  }

  @Get(":token/clients/:clientId")
  getPublicClient(
    @Param("token") token: string,
    @Param("clientId", ParseIntPipe) clientId: number,
    @Req() request: Request
  ): Promise<ClientDetailDto> {
    return this.staffPublicService.findPublicClientById(token, clientId, request);
  }

  @Post(":token/clients/:clientId/archive")
  @HttpCode(HttpStatus.NO_CONTENT)
  archivePublicClient(
    @Param("token") token: string,
    @Param("clientId", ParseIntPipe) clientId: number,
    @Req() request: Request
  ): Promise<void> {
    return this.staffPublicService.archivePublicClient(token, clientId, request);
  }

  @Patch(":token/clients/:clientId")
  updatePublicClient(
    @Param("token") token: string,
    @Param("clientId", ParseIntPipe) clientId: number,
    @Body(new ZodValidationPipe(publicStaffClientUpdateDtoSchema))
    dto: PublicStaffClientUpdateDto,
    @Req() request: Request
  ): Promise<ClientDetailDto> {
    return this.staffPublicService.updatePublicClientById(token, clientId, dto, request);
  }

  @Get(":token/groups/:groupId")
  getPublicGroup(
    @Param("token") token: string,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Req() request: Request
  ): Promise<ClientGroupWithMembersDto> {
    return this.staffPublicService.findPublicGroupById(token, groupId, request);
  }

  @Post(":token/groups")
  @HttpCode(HttpStatus.CREATED)
  createPublicGroup(
    @Param("token") token: string,
    @Body(new ZodValidationPipe(publicStaffGroupCreateDtoSchema))
    dto: PublicStaffGroupCreateDto,
    @Req() request: Request
  ): Promise<ClientGroupWithMembersDto> {
    return this.staffPublicService.createPublicGroup(token, dto, request);
  }

  @Patch(":token/groups/:groupId")
  updatePublicGroup(
    @Param("token") token: string,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Body(new ZodValidationPipe(publicStaffGroupUpdateDtoSchema))
    dto: PublicStaffGroupUpdateDto,
    @Req() request: Request
  ): Promise<ClientGroupWithMembersDto> {
    return this.staffPublicService.updatePublicGroupById(token, groupId, dto, request);
  }

  @Get(":token/appointments")
  async getPublicAppointments(
    @Param("token") token: string,
    @Req() request: Request
  ): Promise<AppointmentDto[]> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.appointmentService.listForPublicStaff(token);
  }

  @Get(":token/appointment-create-context")
  async getAppointmentCreateContext(@Param("token") token: string, @Req() request: Request) {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.getCreateContext(token);
  }

  @Get(":token/clients/:clientId/offerings")
  async getClientOfferings(
    @Param("token") token: string,
    @Param("clientId", ParseIntPipe) clientId: number,
    @Req() request: Request
  ) {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.getClientOfferings(token, clientId);
  }

  @Get(":token/availability")
  async getCreateAvailability(
    @Param("token") token: string,
    @Query(new ZodValidationPipe(appointmentAvailabilityQuerySchema))
    query: AppointmentAvailabilityQuery,
    @Req() request: Request
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.listAvailability(token, query);
  }

  @Post(":token/appointments")
  @HttpCode(HttpStatus.CREATED)
  async createPublicAppointment(
    @Param("token") token: string,
    @Body(new ZodValidationPipe(appointmentCreateDtoSchema)) dto: AppointmentCreateDto,
    @Req() request: Request
  ): Promise<AppointmentDto> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.create(token, dto);
  }

  @Post(":token/appointments/series")
  @HttpCode(HttpStatus.CREATED)
  async createPublicAppointmentSeries(
    @Param("token") token: string,
    @Body(new ZodValidationPipe(appointmentSeriesCreateDtoSchema)) dto: AppointmentSeriesCreateDto,
    @Req() request: Request
  ): Promise<AppointmentSeriesCreateResultDto> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.createSeries(token, dto);
  }

  @Get(":token/appointments/:appointmentId")
  async getPublicAppointment(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Req() request: Request
  ): Promise<AppointmentDto> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.findById(token, appointmentId);
  }

  @Patch(":token/appointments/:appointmentId")
  async updatePublicAppointment(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Body(new ZodValidationPipe(appointmentUpdateDtoSchema)) dto: AppointmentUpdateDto,
    @Req() request: Request
  ): Promise<AppointmentDto> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.update(token, appointmentId, dto);
  }

  @Delete(":token/appointments/:appointmentId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async deletePublicAppointment(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Query("scope") scope: string | undefined,
    @Req() request: Request
  ): Promise<void> {
    await this.staffPublicService.assertPublicAccess(token, request);
    await this.staffPublicAppointmentService.remove(
      token,
      appointmentId,
      scope === "thisAndFollowing" ? "thisAndFollowing" : undefined
    );
  }

  @Post(":token/appointments/:appointmentId/complete")
  @HttpCode(HttpStatus.OK)
  async completePublicAppointment(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Req() request: Request
  ): Promise<AppointmentDto> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.complete(token, appointmentId);
  }

  @Post(":token/appointments/:appointmentId/uncomplete")
  @HttpCode(HttpStatus.OK)
  async uncompletePublicAppointment(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Req() request: Request
  ): Promise<AppointmentDto> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.uncomplete(token, appointmentId);
  }

  @Post(":token/appointments/:appointmentId/cancel")
  @HttpCode(HttpStatus.OK)
  async cancelPublicAppointment(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Body(new ZodValidationPipe(appointmentCancelDtoSchema)) dto: AppointmentCancelDto,
    @Req() request: Request
  ): Promise<AppointmentDto> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.cancel(token, appointmentId, dto);
  }

  @Post(":token/appointments/:appointmentId/uncancel")
  @HttpCode(HttpStatus.OK)
  async uncancelPublicAppointment(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Req() request: Request
  ): Promise<AppointmentDto> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.uncancel(token, appointmentId);
  }

  @Post(":token/appointments/:appointmentId/reschedule")
  @HttpCode(HttpStatus.OK)
  async reschedulePublicAppointment(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Body(new ZodValidationPipe(appointmentRescheduleDtoSchema)) dto: AppointmentRescheduleDto,
    @Req() request: Request
  ): Promise<AppointmentRescheduleResultDto> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.reschedule(token, appointmentId, dto);
  }

  @Post(":token/appointments/:appointmentId/undo-charge")
  @HttpCode(HttpStatus.OK)
  async undoChargePublicAppointment(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Req() request: Request
  ): Promise<AppointmentUndoChargeResultDto> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.undoCharge(token, appointmentId);
  }

  @Get(":token/appointments/:appointmentId/availability")
  async getReschedulePublicAvailability(
    @Param("token") token: string,
    @Param("appointmentId", ParseIntPipe) appointmentId: number,
    @Query(new ZodValidationPipe(appointmentAvailabilityQuerySchema))
    query: AppointmentAvailabilityQuery,
    @Req() request: Request
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    await this.staffPublicService.assertPublicAccess(token, request);
    return this.staffPublicAppointmentService.listRescheduleAvailability(
      token,
      appointmentId,
      query
    );
  }
}
