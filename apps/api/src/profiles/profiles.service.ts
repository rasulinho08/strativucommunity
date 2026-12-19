import { HttpStatus, Injectable } from '@nestjs/common';
import {
  MEMBERS_PAGE_SIZE,
  badgesFor,
  levelFor,
  type MemberCard,
  type MemberCardList,
  type MemberProfile,
  type MentorProfile,
  type OwnPublicProfile,
  type membersQuerySchema,
  type updatePublicProfileSchema,
} from '@strativu/shared';
import type { z } from 'zod';
import { ApiException } from '#/common/api.exception.js';
import { PointsService } from '#/gamification/points.service.js';
import { Prisma, type Member } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';
import { freeHandle, handleFromName } from './handle.js';
import { asLinks, asStrings, profileCompleteness } from './profile.utils.js';
import { toMentorProfile, type MentorRow } from './mentor.mapper.js';

type Viewer = Pick<Member, 'id' | 'role'> | null;

export function toMemberCard(member: Member, isMentor: boolean): MemberCard {
  return {
    id: member.id,
    handle: member.handle ?? '',
    name: member.name,
    headline: member.headline,
    segment: member.segment,
    location: member.location,
    skills: asStrings(member.skills),
    points: member.points,
    level: levelFor(member.points).level,
    isMentor,
    joinedAt: member.createdAt.toISOString(),
  };
}

@Injectable()
export class ProfilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly points: PointsService,
  ) {}

  /** Give a member a handle if they don't have one yet (sign-up and older accounts). */
  async ensureHandle(member: Pick<Member, 'id' | 'name' | 'handle'>): Promise<string> {
    if (member.handle) return member.handle;
    const base = handleFromName(member.name);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const taken = await this.prisma.member.findMany({
        where: { handle: { startsWith: base } },
        select: { handle: true },
      });
      const handle = freeHandle(base, new Set(taken.flatMap((m) => (m.handle ? [m.handle] : []))));
      try {
        await this.prisma.member.update({ where: { id: member.id }, data: { handle } });
        return handle;
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'))
          throw error;
      }
    }
    throw new ApiException(HttpStatus.CONFLICT, 'HANDLE_TAKEN', 'Could not pick a free handle.');
  }

  async own(member: Member): Promise<OwnPublicProfile> {
    const handle = await this.ensureHandle(member);
    const skills = asStrings(member.skills);
    const links = asLinks(member.links);
    return {
      handle,
      headline: member.headline,
      bio: member.bio,
      location: member.location,
      skills,
      links,
      visibility: member.visibility,
      completeness: profileCompleteness({ ...member, skills, links }),
    };
  }

  async update(
    member: Member,
    input: z.output<typeof updatePublicProfileSchema>,
  ): Promise<OwnPublicProfile> {
    let updated: Member;
    try {
      updated = await this.prisma.member.update({
        where: { id: member.id },
        data: {
          handle: input.handle,
          headline: input.headline,
          bio: input.bio,
          location: input.location,
          skills: [...new Set(input.skills.map((s) => s.trim()))],
          links: input.links,
          visibility: input.visibility,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ApiException(HttpStatus.CONFLICT, 'HANDLE_TAKEN', 'That handle is taken.', {
          fieldErrors: [{ path: 'handle', message: 'That handle is taken.', code: 'custom' }],
        });
      }
      throw error;
    }
    const own = await this.own(updated);
    if (own.completeness === 100) await this.points.award(member.id, 'profile_completed');
    return own;
  }

  private visibleWhere(viewer: Viewer): Prisma.MemberWhereInput {
    if (viewer?.role === 'admin') return { handle: { not: null } };
    return {
      handle: { not: null },
      visibility: viewer ? { in: ['public', 'members'] } : 'public',
    };
  }

  async directory(
    query: z.output<typeof membersQuerySchema>,
    viewer: Viewer,
  ): Promise<MemberCardList> {
    const where: Prisma.MemberWhereInput = {
      ...this.visibleWhere(viewer),
      ...(query.segment ? { segment: query.segment } : {}),
      ...(query.mentors ? { mentorProfile: { status: 'approved' } } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q } },
              { headline: { contains: query.q } },
              { handle: { contains: query.q.toLowerCase() } },
            ],
          }
        : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.member.count({ where }),
      this.prisma.member.findMany({
        where,
        include: { mentorProfile: { select: { status: true } } },
        orderBy: [{ points: 'desc' }, { createdAt: 'asc' }],
        skip: (query.page - 1) * MEMBERS_PAGE_SIZE,
        take: MEMBERS_PAGE_SIZE,
      }),
    ]);
    return {
      items: rows.map((row) => toMemberCard(row, row.mentorProfile?.status === 'approved')),
      page: query.page,
      pageSize: MEMBERS_PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / MEMBERS_PAGE_SIZE)),
    };
  }

  async profile(handle: string, viewer: Viewer): Promise<MemberProfile> {
    const member = await this.prisma.member.findFirst({
      where: { handle: handle.toLowerCase() },
      include: { mentorProfile: true },
    });
    const isSelf = viewer?.id === member?.id;
    const visible =
      member &&
      (isSelf ||
        viewer?.role === 'admin' ||
        member.visibility === 'public' ||
        (member.visibility === 'members' && viewer !== null));
    if (!member || !visible) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Profile not found.');
    }

    const [
      eventsAttended,
      postsPublished,
      mentoringGiven,
      mentoringReceived,
      feedbackGiven,
      posts,
    ] = await Promise.all([
      this.prisma.eventRegistration.count({ where: { memberId: member.id, status: 'attended' } }),
      this.prisma.blogPost.count({ where: { authorId: member.id, status: 'published' } }),
      this.prisma.mentorshipRequest.count({ where: { mentorId: member.id, status: 'completed' } }),
      this.prisma.mentorshipRequest.count({ where: { menteeId: member.id, status: 'completed' } }),
      this.prisma.feedback.count({ where: { authorId: member.id } }),
      this.prisma.blogPost.findMany({
        where: { authorId: member.id, status: 'published' },
        orderBy: { publishedAt: 'desc' },
        take: 5,
        select: { slug: true, title: true, publishedAt: true },
      }),
    ]);
    const skills = asStrings(member.skills);
    const links = asLinks(member.links);
    const approvedMentor = member.mentorProfile?.status === 'approved';
    const mentor: MentorProfile | null =
      approvedMentor && member.mentorProfile
        ? await this.mentorWithStats(member.mentorProfile)
        : null;

    return {
      ...toMemberCard(member, approvedMentor),
      bio: member.bio,
      links,
      visibility: member.visibility,
      badges: badgesFor({
        joinedAt: member.createdAt,
        profileComplete: profileCompleteness({ ...member, skills, links }) === 100,
        eventsAttended,
        postsPublished,
        isMentor: approvedMentor,
        mentoringReceived,
        feedbackGiven,
      }),
      stats: {
        eventsAttended,
        postsPublished,
        mentoringSessions: mentoringGiven + mentoringReceived,
        feedbackGiven,
      },
      mentor,
      recentPosts: posts.map((p) => ({ ...p, publishedAt: p.publishedAt?.toISOString() ?? null })),
    };
  }

  /** Mentor profile plus completed sessions and rating from mentees. */
  async mentorWithStats(row: MentorRow): Promise<MentorProfile> {
    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);
    const [sessionsCompleted, rating, thisMonth, bookings, sessionRating] = await Promise.all([
      this.prisma.mentorshipRequest.count({
        where: { mentorId: row.memberId, status: 'completed' },
      }),
      this.prisma.feedback.aggregate({
        where: { kind: 'mentor', subjectId: row.memberId },
        _avg: { rating: true },
        _count: { _all: true },
      }),
      this.prisma.mentorshipRequest.count({
        where: {
          mentorId: row.memberId,
          status: { in: ['accepted', 'completed'] },
          respondedAt: { gte: monthStart },
        },
      }),
      this.prisma.mentorBooking.count({ where: { mentorId: row.memberId } }),
      this.prisma.mentorSessionFeedback.aggregate({
        where: { mentorId: row.memberId },
        _avg: { rating: true },
        _count: { _all: true },
      }),
    ]);
    return toMentorProfile(row, {
      sessionsCompleted,
      rating: rating._avg.rating === null ? null : Math.round(rating._avg.rating * 10) / 10,
      reviews: rating._count._all,
      acceptingRequests: row.status === 'approved' && thisMonth < row.monthlyCapacity,
      bookings,
      sessionRating:
        sessionRating._avg.rating === null ? null : Math.round(sessionRating._avg.rating * 10) / 10,
      sessionReviews: sessionRating._count._all,
    });
  }
}
