import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  adminMembersQuerySchema,
  adminUpdateMemberSchema,
  type AdminMember,
  type AdminStats,
  type Paginated,
} from '@strativu/shared';
import { ActivityService } from '#/activity/activity.service.js';
import { AdminOnly, CurrentMember } from '#/auth/auth.guard.js';
import { Client, type ClientContext } from '#/common/client-context.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import type { Member } from '#/generated/prisma/client.js';
import { AdminService } from './admin.service.js';

class MembersQuery extends createZodDto(adminMembersQuerySchema) {}
class UpdateMemberBody extends createZodDto(adminUpdateMemberSchema) {}

@ApiTags('admin')
@Controller('admin')
@AdminOnly()
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly activity: ActivityService,
  ) {}

  @Get('stats')
  @ApiOperation({ summary: 'Member counts for the dashboard' })
  stats(): Promise<AdminStats> {
    return this.admin.stats();
  }

  @Get('members')
  @ApiOperation({ summary: 'Search and page through members' })
  list(@Query() query: MembersQuery): Promise<Paginated<AdminMember>> {
    return this.admin.list(query);
  }

  @Get('members/export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="strativu-members.csv"')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Export members (same filters as the list) as CSV' })
  async exportCsv(
    @Query() query: MembersQuery,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<string> {
    await this.activity.audit(actor, 'members.export', client);
    return this.admin.exportCsv(query);
  }

  @Get('members/:id')
  @ApiOperation({ summary: 'One member' })
  get(@Param('id', new ParseUUIDPipe()) id: string): Promise<AdminMember> {
    return this.admin.get(id);
  }

  @Patch('members/:id')
  @ApiOperation({ summary: 'Change journey stage and/or role' })
  @ApiBody({ schema: UpdateMemberBody.jsonSchema })
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateMemberBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<AdminMember> {
    const member = await this.admin.update(id, body);
    await this.activity.audit(actor, 'member.update', client, {
      type: 'member',
      id,
      label: `${member.email} (${[body.role && `role=${body.role}`, body.journeyStage && `stage=${body.journeyStage}`].filter(Boolean).join(', ')})`,
    });
    return member;
  }

  @Delete('members/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a member and their sessions' })
  async remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<void> {
    const member = await this.admin.get(id);
    await this.admin.remove(id);
    await this.activity.audit(actor, 'member.delete', client, {
      type: 'member',
      id,
      label: member.email,
    });
  }
}
