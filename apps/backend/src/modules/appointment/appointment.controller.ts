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
  UseGuards
} from "@nestjs/common";
import {
  type AppointmentAvailabilityBlockDto,
  appointmentCancelDtoSchema,
  appointmentCreateDtoSchema,
  appointmentRescheduleDtoSchema,
  appointmentUpdateDtoSchema,
  type AppointmentCancelDto,
  type AppointmentDto,
  type AppointmentCreateDto,
  appointmentMutationScopeSchema,
  type AppointmentRescheduleDto,
  type AppointmentRescheduleResultDto,
  appointmentSeriesCreateDtoSchema,
  type AppointmentSeriesCreateDto,
  type AppointmentSeriesCreateResultDto,
  type AppointmentUndoChargeResultDto,
  type AppointmentUpdateDto
} from "@verseup/core";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AppAccessGuard } from "../../common/guards/app-access.guard";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { AppointmentService } from "./appointment.service";
import {
  appointmentListQuerySchema,
  type AppointmentListQuery
} from "./dto/appointment-list.query";
import {
  appointmentAvailabilityQuerySchema,
  type AppointmentAvailabilityQuery
} from "./dto/appointment-availability.query";

@Controller("appointments")
@UseGuards(JwtAuthGuard, AppAccessGuard)
export class AppointmentController {
  constructor(private readonly appointmentService: AppointmentService) {}

  @Get("availability")
  listAvailability(
    @CurrentUser() userId: number,
    @Query(new ZodValidationPipe(appointmentAvailabilityQuerySchema))
    query: AppointmentAvailabilityQuery
  ): Promise<AppointmentAvailabilityBlockDto[]> {
    return this.appointmentService.listAvailability(userId, query);
  }

  @Get(":id")
  findById(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) appointmentId: number
  ): Promise<AppointmentDto> {
    return this.appointmentService.findById(userId, appointmentId);
  }

  @Get()
  list(
    @CurrentUser() userId: number,
    @Query(new ZodValidationPipe(appointmentListQuerySchema)) query: AppointmentListQuery
  ): Promise<AppointmentDto[]> {
    return this.appointmentService.list(userId, query);
  }

  @Post()
  create(
    @CurrentUser() userId: number,
    @Body(new ZodValidationPipe(appointmentCreateDtoSchema))
    body: AppointmentCreateDto
  ): Promise<AppointmentDto> {
    return this.appointmentService.create(userId, body);
  }

  @Post("series")
  createSeries(
    @CurrentUser() userId: number,
    @Body(new ZodValidationPipe(appointmentSeriesCreateDtoSchema))
    body: AppointmentSeriesCreateDto
  ): Promise<AppointmentSeriesCreateResultDto> {
    return this.appointmentService.createSeries(userId, body);
  }

  @Patch(":id")
  update(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) appointmentId: number,
    @Body(new ZodValidationPipe(appointmentUpdateDtoSchema))
    body: AppointmentUpdateDto
  ): Promise<AppointmentDto> {
    return this.appointmentService.update(userId, appointmentId, body);
  }

  @Post(":id/complete")
  complete(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) appointmentId: number
  ): Promise<AppointmentDto> {
    return this.appointmentService.complete(userId, appointmentId);
  }

  @Post(":id/uncomplete")
  uncomplete(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) appointmentId: number
  ): Promise<AppointmentDto> {
    return this.appointmentService.uncomplete(userId, appointmentId);
  }

  @Post(":id/cancel")
  cancel(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) appointmentId: number,
    @Body(new ZodValidationPipe(appointmentCancelDtoSchema)) body: AppointmentCancelDto
  ): Promise<AppointmentDto> {
    return this.appointmentService.cancel(userId, appointmentId, body);
  }

  @Post(":id/uncancel")
  uncancel(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) appointmentId: number
  ): Promise<AppointmentDto> {
    return this.appointmentService.uncancel(userId, appointmentId);
  }

  @Post(":id/reschedule")
  reschedule(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) appointmentId: number,
    @Body(new ZodValidationPipe(appointmentRescheduleDtoSchema))
    body: AppointmentRescheduleDto
  ): Promise<AppointmentRescheduleResultDto> {
    return this.appointmentService.reschedule(userId, appointmentId, body);
  }

  @Post(":id/undo-charge")
  undoCharge(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) appointmentId: number
  ): Promise<AppointmentUndoChargeResultDto> {
    return this.appointmentService.undoCharge(userId, appointmentId);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) appointmentId: number,
    @Query("scope") scope?: string
  ): Promise<void> {
    await this.appointmentService.remove(
      userId,
      appointmentId,
      appointmentMutationScopeSchema.optional().parse(scope)
    );
  }
}
