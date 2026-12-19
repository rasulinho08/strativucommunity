import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { trackEventSchema, type CommunityOverview, type MemberDashboard } from '@strativu/shared';
import {
  AdminOnly,
  Authenticated,
  CurrentMember,
  OptionalAuth,
  OptionalMember,
} from '#/auth/auth.guard.js';
import { Client, type ClientContext } from '#/common/client-context.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import type { Member } from '#/generated/prisma/client.js';
import { CommunityService } from './community.service.js';

class TrackBody extends createZodDto(trackEventSchema) {}

@ApiTags('community')
@Controller()
export class CommunityController {
  constructor(private readonly community: CommunityService) {}

  @Post('analytics/event')
  @OptionalAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Record a UI event (click, share, form step)' })
  @ApiBody({ schema: TrackBody.jsonSchema })
  async track(
    @Body() body: TrackBody,
    @Client() client: ClientContext,
    @OptionalMember() member: Member | null,
    @Headers('dnt') dnt: string | undefined,
    @Headers('sec-gpc') gpc: string | undefined,
  ): Promise<void> {
    await this.community.track(body, client, member, dnt === '1' || gpc === '1');
  }

  @Get('account/dashboard')
  @Authenticated()
  @ApiOperation({ summary: 'My events, mentoring, points, badges and feedback to give' })
  dashboard(@CurrentMember() member: Member): Promise<MemberDashboard> {
    return this.community.dashboard(member);
  }

  @Get('admin/community/overview')
  @AdminOnly()
  @ApiOperation({ summary: 'Events, mentoring, feedback and engagement numbers' })
  overview(): Promise<CommunityOverview> {
    return this.community.overview();
  }
}
