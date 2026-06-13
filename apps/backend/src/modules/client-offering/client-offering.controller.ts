import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards
} from "@nestjs/common";
import {
  clientOfferingAddUnitsDtoSchema,
  clientOfferingCustomizeDtoSchema,
  type ClientOfferingAddUnitsDto,
  type ClientOfferingCustomizeDto,
  type ClientOfferingDetailsDto
} from "@verseup/core";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AppAccessGuard } from "../../common/guards/app-access.guard";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { ClientOfferingService } from "./client-offering.service";

@Controller("client-offerings")
export class ClientOfferingController {
  constructor(private readonly clientOfferingService: ClientOfferingService) {}

  @Patch(":id")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  update(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(clientOfferingCustomizeDtoSchema)) dto: ClientOfferingCustomizeDto
  ): Promise<ClientOfferingDetailsDto> {
    return this.clientOfferingService.update(userId, id, dto);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.clientOfferingService.remove(userId, id);
  }

  @Post(":id/extra-units")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  addExtraUnits(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(clientOfferingAddUnitsDtoSchema))
    dto: ClientOfferingAddUnitsDto
  ): Promise<ClientOfferingDetailsDto> {
    return this.clientOfferingService.addExtraUnits(userId, id, dto);
  }

  @Post(":id/extra-appointments")
  @UseGuards(JwtAuthGuard, AppAccessGuard)
  addExtraAppointments(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(clientOfferingAddUnitsDtoSchema))
    dto: ClientOfferingAddUnitsDto
  ): Promise<ClientOfferingDetailsDto> {
    return this.clientOfferingService.addExtraUnits(userId, id, dto);
  }
}
