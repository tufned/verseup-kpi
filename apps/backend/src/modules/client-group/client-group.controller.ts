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
  clientGroupCreateDtoSchema,
  clientGroupMemberCreateDtoSchema,
  clientGroupUpdateDtoSchema,
  type ClientGroupCreateDto,
  type ClientGroupMemberCreateDto,
  type ClientGroupUpdateDto
} from "@verseup/core";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { ClientGroupService } from "./client-group.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AppAccessGuard } from "../../common/guards/app-access.guard";

@Controller("client-groups")
@UseGuards(JwtAuthGuard, AppAccessGuard)
export class ClientGroupController {
  constructor(private readonly clientGroupService: ClientGroupService) {}

  @Get()
  list(@CurrentUser() userId: number) {
    return this.clientGroupService.findAll(userId);
  }

  @Get(":id")
  getOne(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.clientGroupService.findOne(userId, id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() userId: number,
    @Body(new ZodValidationPipe(clientGroupCreateDtoSchema)) dto: ClientGroupCreateDto
  ) {
    return this.clientGroupService.create(userId, dto);
  }

  @Patch(":id")
  update(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(clientGroupUpdateDtoSchema)) dto: ClientGroupUpdateDto
  ) {
    return this.clientGroupService.update(userId, id, dto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() userId: number, @Param("id", ParseIntPipe) id: number) {
    return this.clientGroupService.remove(userId, id);
  }

  @Post(":id/members")
  @HttpCode(HttpStatus.CREATED)
  addMember(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(clientGroupMemberCreateDtoSchema)) dto: ClientGroupMemberCreateDto
  ) {
    return this.clientGroupService.addMember(userId, id, dto.clientId);
  }

  @Delete(":id/members/:clientId")
  @HttpCode(HttpStatus.NO_CONTENT)
  removeMember(
    @CurrentUser() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Param("clientId", ParseIntPipe) clientId: number
  ) {
    return this.clientGroupService.removeMember(userId, id, clientId);
  }
}
