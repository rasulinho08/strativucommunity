import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  leaderboardQuerySchema,
  membersQuerySchema,
  updatePublicProfileSchema,
  type LeaderboardEntry,
  type MemberCardList,
  type MemberProfile,
  type OwnPublicProfile,
} from '@strativu/shared';
import { Authenticated, CurrentMember, OptionalAuth, OptionalMember } from '#/auth/auth.guard.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import { PointsService } from '#/gamification/points.service.js';
import type { Member } from '#/generated/prisma/client.js';
import { ProfilesService } from './profiles.service.js';

class ProfileBody extends createZodDto(updatePublicProfileSchema) {}
class MembersQuery extends createZodDto(membersQuerySchema) {}
class LeaderboardQuery extends createZodDto(leaderboardQuerySchema) {}

@ApiTags('profiles')
@Controller()
export class ProfilesController {
  constructor(
    private readonly profiles: ProfilesService,
    private readonly points: PointsService,
  ) {}

  @Get('account/profile')
  @Authenticated()
  @ApiOperation({ summary: 'My public profile (editable part)' })
  own(@CurrentMember() member: Member): Promise<OwnPublicProfile> {
    return this.profiles.own(member);
  }

  @Patch('account/profile')
  @Authenticated()
  @ApiOperation({ summary: 'Update my public profile' })
  @ApiBody({ schema: ProfileBody.jsonSchema })
  update(@CurrentMember() member: Member, @Body() body: ProfileBody): Promise<OwnPublicProfile> {
    return this.profiles.update(member, body);
  }

  @Get('members')
  @OptionalAuth()
  @ApiOperation({ summary: 'Member directory (public profiles; members-only ones when signed in)' })
  directory(
    @Query() query: MembersQuery,
    @OptionalMember() viewer: Member | null,
  ): Promise<MemberCardList> {
    return this.profiles.directory(query, viewer);
  }

  @Get('members/:handle')
  @OptionalAuth()
  @ApiOperation({ summary: 'One member profile' })
  profile(
    @Param('handle') handle: string,
    @OptionalMember() viewer: Member | null,
  ): Promise<MemberProfile> {
    return this.profiles.profile(handle, viewer);
  }

  @Get('leaderboard')
  @OptionalAuth()
  @ApiOperation({ summary: 'Top members by points' })
  leaderboard(
    @Query() query: LeaderboardQuery,
    @OptionalMember() viewer: Member | null,
  ): Promise<LeaderboardEntry[]> {
    return this.points.leaderboard(query.period, viewer !== null);
  }
}
