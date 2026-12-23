import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  adminMentorCreateSchema,
  adminMentorDecisionSchema,
  adminMentorUpdateSchema,
  adminMentorsQuerySchema,
  mentorApplicationSchema,
  mentorsQuerySchema,
  mentorshipActionSchema,
  mentorshipRequestSchema,
  type AdminMentorDetail,
  type MentorCardList,
  type MentorProfile,
  type MentorshipRequest,
} from '@strativu/shared';
import { ActivityService } from '#/activity/activity.service.js';
import {
  AdminOnly,
  Authenticated,
  CurrentMember,
  OptionalAuth,
  OptionalMember,
} from '#/auth/auth.guard.js';
import { Client, type ClientContext } from '#/common/client-context.js';
import { StrictThrottle } from '#/common/throttle.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import type { Member } from '#/generated/prisma/client.js';
import { MentorsService } from './mentors.service.js';

class ApplicationBody extends createZodDto(mentorApplicationSchema) {}
class MentorsQuery extends createZodDto(mentorsQuerySchema) {}
class AdminMentorsQuery extends createZodDto(adminMentorsQuerySchema) {}
class DecisionBody extends createZodDto(adminMentorDecisionSchema) {}
class AdminCreateBody extends createZodDto(adminMentorCreateSchema) {}
class AdminUpdateBody extends createZodDto(adminMentorUpdateSchema) {}
class RequestBody extends createZodDto(mentorshipRequestSchema) {}
class ActionBody extends createZodDto(mentorshipActionSchema) {}

@ApiTags('mentors')
@Controller()
export class MentorsController {
  constructor(
    private readonly mentors: MentorsService,
    private readonly activity: ActivityService,
  ) {}

  @Get('mentors')
  @OptionalAuth()
  @ApiOperation({ summary: 'Approved mentors' })
  list(
    @Query() query: MentorsQuery,
    @OptionalMember() viewer: Member | null,
  ): Promise<MentorCardList> {
    return this.mentors.list(query, viewer);
  }

  @Get('mentors/me')
  @Authenticated()
  @ApiOperation({ summary: 'My mentor profile, if any' })
  own(@CurrentMember() member: Member): Promise<MentorProfile | null> {
    return this.mentors.own(member);
  }

  @Post('mentors/apply')
  @Authenticated()
  @StrictThrottle()
  @ApiOperation({ summary: 'Apply to become a mentor' })
  @ApiBody({ schema: ApplicationBody.jsonSchema })
  apply(@CurrentMember() member: Member, @Body() body: ApplicationBody): Promise<MentorProfile> {
    return this.mentors.apply(member, body);
  }

  @Patch('mentors/me')
  @Authenticated()
  @ApiOperation({ summary: 'Update my mentor profile' })
  @ApiBody({ schema: ApplicationBody.jsonSchema })
  update(@CurrentMember() member: Member, @Body() body: ApplicationBody): Promise<MentorProfile> {
    return this.mentors.updateOwn(member, body);
  }

  @Get('mentorship/requests')
  @Authenticated()
  @ApiOperation({ summary: 'My mentorship requests (as mentee and as mentor)' })
  mine(@CurrentMember() member: Member) {
    return this.mentors.mine(member);
  }

  @Post('mentorship/requests')
  @Authenticated()
  @StrictThrottle()
  @ApiOperation({ summary: 'Ask a mentor for a session' })
  @ApiBody({ schema: RequestBody.jsonSchema })
  request(@CurrentMember() member: Member, @Body() body: RequestBody): Promise<MentorshipRequest> {
    return this.mentors.request(member, body);
  }

  @Post('mentorship/requests/:id/action')
  @Authenticated()
  @ApiOperation({ summary: 'Accept, decline, complete or cancel a request' })
  @ApiBody({ schema: ActionBody.jsonSchema })
  act(
    @CurrentMember() member: Member,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: ActionBody,
  ): Promise<MentorshipRequest> {
    return this.mentors.act(member, id, body);
  }

  @Get('admin/mentors')
  @AdminOnly()
  @ApiOperation({ summary: 'Mentor applications and mentors' })
  adminList(@Query() query: AdminMentorsQuery): Promise<MentorCardList> {
    return this.mentors.adminList(query);
  }

  @Post('admin/mentors')
  @AdminOnly()
  @ApiOperation({ summary: 'Add a mentor on their behalf' })
  @ApiBody({ schema: AdminCreateBody.jsonSchema })
  async adminCreate(
    @Body() body: AdminCreateBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<AdminMentorDetail> {
    const mentor = await this.mentors.adminCreate(body);
    await this.activity.audit(actor, 'mentor.create', client, {
      type: 'member',
      id: mentor.memberId,
      label: mentor.email,
    });
    return mentor;
  }

  @Get('admin/mentors/:memberId')
  @AdminOnly()
  @ApiOperation({ summary: 'One mentor, for editing' })
  adminGet(@Param('memberId', new ParseUUIDPipe()) memberId: string): Promise<AdminMentorDetail> {
    return this.mentors.adminGet(memberId);
  }

  @Put('admin/mentors/:memberId')
  @AdminOnly()
  @ApiOperation({ summary: 'Edit a mentor' })
  @ApiBody({ schema: AdminUpdateBody.jsonSchema })
  async adminUpdate(
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @Body() body: AdminUpdateBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<AdminMentorDetail> {
    const mentor = await this.mentors.adminUpdate(memberId, body);
    await this.activity.audit(actor, 'mentor.update', client, {
      type: 'member',
      id: memberId,
      label: mentor.email,
    });
    return mentor;
  }

  @Patch('admin/mentors/:memberId')
  @AdminOnly()
  @ApiOperation({ summary: 'Approve, reject or pause a mentor' })
  @ApiBody({ schema: DecisionBody.jsonSchema })
  async decide(
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @Body() body: DecisionBody,
    @CurrentMember() actor: Member,
    @Client() client: ClientContext,
  ): Promise<MentorProfile> {
    const { email, profile } = await this.mentors.decide(memberId, body);
    await this.activity.audit(actor, body.status ? 'mentor.decide' : 'mentor.update', client, {
      type: 'member',
      id: memberId,
      label: body.status ? `${email} → ${body.status}` : email,
    });
    return profile;
  }
}
