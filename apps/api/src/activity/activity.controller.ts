import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  adminAuditQuerySchema,
  adminEventsQuerySchema,
  adminSessionsQuerySchema,
  type ActiveSessionList,
  type AuditLogList,
  type AuthEventList,
  type MemberActivity,
} from '@strativu/shared';
import { AdminOnly, CurrentMember } from '#/auth/auth.guard.js';
import { Client, type ClientContext } from '#/common/client-context.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import type { Member } from '#/generated/prisma/client.js';
import { ActivityService } from './activity.service.js';

class EventsQuery extends createZodDto(adminEventsQuerySchema) {}
class SessionsQuery extends createZodDto(adminSessionsQuerySchema) {}
class AuditQuery extends createZodDto(adminAuditQuerySchema) {}

@ApiTags('admin')
@Controller('admin/activity')
@AdminOnly()
export class ActivityController {
  constructor(private readonly activity: ActivityService) {}

  @Get('events')
  @ApiOperation({ summary: 'Account events: sign-ups, logins, failed logins, logouts …' })
  events(@Query() query: EventsQuery): Promise<AuthEventList> {
    return this.activity.events(query);
  }

  @Get('sessions')
  @ApiOperation({ summary: 'Signed-in browsers (not expired), most recently used first' })
  sessions(@Query() query: SessionsQuery): Promise<ActiveSessionList> {
    return this.activity.sessions(query);
  }

  @Delete('sessions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Sign one browser out' })
  revoke(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<void> {
    return this.activity.revokeSession(actor, id, client);
  }

  @Delete('members/:id/sessions')
  @ApiOperation({ summary: 'Sign a member out everywhere' })
  revokeAll(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<{ revoked: number }> {
    return this.activity.revokeAllSessions(actor, id, client);
  }

  @Get('members/:id')
  @ApiOperation({ summary: "One member's sessions and recent account events" })
  member(@Param('id', new ParseUUIDPipe()) id: string): Promise<MemberActivity> {
    return this.activity.memberActivity(id);
  }

  @Get('audit')
  @ApiOperation({ summary: 'What admins did' })
  audit(@Query() query: AuditQuery): Promise<AuditLogList> {
    return this.activity.auditLog(query);
  }
}
