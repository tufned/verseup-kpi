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
  Put,
  UseGuards
} from "@nestjs/common";
import {
  staffAssignmentMutationDtoSchema,
  staffCreateDtoSchema,
  staffEarningCreateDtoSchema,
  staffEarningsMarkPaidDtoSchema,
  staffOfferingRateUpdateDtoSchema,
  staffUpdateDtoSchema,
  type StaffAssignmentMutationDto,
  type StaffCreateDto,
  type StaffEarningCreateDto,
  type StaffEarningsMarkPaidDto,
  type StaffOfferingRateUpdateDto,
  type StaffUpdateDto
} from "@verseup/core";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { StaffService } from "./staff.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AppAccessGuard } from "../../common/guards/app-access.guard";
import { TeamsAppAccessGuard } from "../../common/guards/teams-app-access.guard";

@Controller("staff")
@UseGuards(JwtAuthGuard, AppAccessGuard, TeamsAppAccessGuard)
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Get()
  list(@CurrentUser() userId: number) {
    return this.staffService.findAll(userId);
  }

  @Get("assignable")
  listAssignableTargets(@CurrentUser() userId: number) {
    return this.staffService.findAssignableTargets(userId);
  }

  @Get(":id")
  getOne(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.staffService.findOne(userId, id);
  }

  @Post(":id/assignments")
  @HttpCode(HttpStatus.OK)
  assign(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(staffAssignmentMutationDtoSchema)) dto: StaffAssignmentMutationDto
  ) {
    return this.staffService.assignTarget(userId, id, dto.kind, dto.id);
  }

  @Delete(":id/assignments")
  @HttpCode(HttpStatus.OK)
  unassign(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(staffAssignmentMutationDtoSchema)) dto: StaffAssignmentMutationDto
  ) {
    return this.staffService.unassignTarget(userId, id, dto.kind, dto.id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() userId: number,
    @Body(new ZodValidationPipe(staffCreateDtoSchema)) dto: StaffCreateDto
  ) {
    return this.staffService.create(userId, dto);
  }

  @Patch(":id")
  update(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(staffUpdateDtoSchema)) dto: StaffUpdateDto
  ) {
    return this.staffService.update(userId, id, dto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.staffService.remove(userId, id);
  }

  @Put(":id/offerings/:offeringId/rate")
  updateOfferingRate(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Param("offeringId", ParseIntPipe) offeringId: number,
    @Body(new ZodValidationPipe(staffOfferingRateUpdateDtoSchema)) dto: StaffOfferingRateUpdateDto
  ) {
    return this.staffService.updateOfferingRate(userId, id, offeringId, dto);
  }

  @Get(":id/earnings")
  listEarnings(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.staffService.findEarnings(userId, id);
  }

  @Post(":id/earnings")
  @HttpCode(HttpStatus.CREATED)
  createEarning(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(staffEarningCreateDtoSchema)) dto: StaffEarningCreateDto
  ) {
    return this.staffService.createEarning(userId, id, dto);
  }

  @Post(":id/earnings/mark-paid")
  @HttpCode(HttpStatus.OK)
  markEarningsPaid(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(staffEarningsMarkPaidDtoSchema)) dto: StaffEarningsMarkPaidDto
  ) {
    return this.staffService.markEarningsPaid(userId, id, dto.earningIds);
  }
}
