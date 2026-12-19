import { Injectable } from '@nestjs/common';
import {
  levelFor,
  badgesFor,
  type CommunityOverview,
  type MemberDashboard,
  type trackEventSchema,
} from '@strativu/shared';
import type { z } from 'zod';
import { visitorHash } from '#/analytics/visitor-hash.js';
import type { ClientContext } from '#/common/client-context.js';
import { parseUserAgent } from '#/common/user-agent.js';
import { AppConfigService } from '#/config/app-config.service.js';
import { EventsService } from '#/events/events.service.js';
import { FeedbackService } from '#/feedback/feedback.service.js';
import { PointsService } from '#/gamification/points.service.js';
import type { Member } from '#/generated/prisma/client.js';
import { MentorsService } from '#/mentors/mentors.service.js';
import { PrismaService } from '#/prisma/prisma.service.js';
import { asLinks, asStrings, profileCompleteness } from '#/profiles/profile.utils.js';
import { ProfilesService } from '#/profiles/profiles.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class CommunityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
    private readonly points: PointsService,
    private readonly profiles: ProfilesService,
    private readonly mentors: MentorsService,
    private readonly events: EventsService,
    private readonly feedback: FeedbackService,
  ) {}

  /** Record a UI event (click, share, form step). Bots and opt-outs are skipped. */
  async track(
    input: z.output<typeof trackEventSchema>,
    client: ClientContext,
    member: Member | null,
    optOut: boolean,
  ): Promise<void> {
    if (optOut || !client.ip || !client.userAgent) return;
    const ua = parseUserAgent(client.userAgent);
    if (ua.device === 'bot') return;
    const now = new Date();
    await this.prisma.trackEvent.create({
      data: {
        createdAt: now,
        name: input.name,
        path: input.path.slice(0, 300),
        props: input.props,
        visitorHash: visitorHash(this.config.get('APP_SECRET'), now, client.ip, client.userAgent),
        memberId: member?.id ?? null,
        device: ua.device,
      },
    });
  }

  async dashboard(member: Member): Promise<MemberDashboard> {
    const handle = await this.profiles.ensureHandle(member);
    const now = new Date();
    const skills = asStrings(member.skills);
    const links = asLinks(member.links);
    const [
      registrations,
      pastRegistrations,
      mentorship,
      mentorRow,
      recentPoints,
      posts,
      eventsAttended,
      postsPublished,
      mentoringReceived,
      feedbackGiven,
    ] = await Promise.all([
      this.prisma.eventRegistration.findMany({
        where: {
          memberId: member.id,
          status: { in: ['registered', 'waitlisted'] },
          event: { endsAt: { gte: now } },
        },
        include: { event: true },
        orderBy: { event: { startsAt: 'asc' } },
        take: 10,
      }),
      this.prisma.eventRegistration.findMany({
        where: {
          memberId: member.id,
          OR: [{ status: 'attended' }, { status: 'registered', event: { endsAt: { lt: now } } }],
          event: { endsAt: { gte: new Date(now.getTime() - 60 * DAY_MS) } },
        },
        include: { event: { select: { id: true, title: true } } },
      }),
      this.mentors.mine(member),
      this.prisma.mentorProfile.findUnique({
        where: { memberId: member.id },
        select: { status: true },
      }),
      this.points.history(member.id, 10),
      this.prisma.blogPost.findMany({
        where: { authorId: member.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: { id: true, title: true, status: true, slug: true },
      }),
      this.prisma.eventRegistration.count({ where: { memberId: member.id, status: 'attended' } }),
      this.prisma.blogPost.count({ where: { authorId: member.id, status: 'published' } }),
      this.prisma.mentorshipRequest.count({ where: { menteeId: member.id, status: 'completed' } }),
      this.prisma.feedback.count({ where: { authorId: member.id } }),
    ]);

    const given = await this.prisma.feedback.findMany({
      where: { authorId: member.id, kind: { in: ['event', 'mentor', 'mentee'] } },
      select: { kind: true, targetId: true },
    });
    const done = new Set(given.map((g) => `${g.kind}:${g.targetId}`));
    const feedbackDue: MemberDashboard['feedbackDue'] = [
      ...pastRegistrations
        .filter((r) => !done.has(`event:${r.event.id}`))
        .map((r) => ({ kind: 'event' as const, targetId: r.event.id, label: r.event.title })),
      ...mentorship.asMentee
        .filter((r) => r.status === 'completed' && !r.myFeedbackGiven)
        .map((r) => ({ kind: 'mentor' as const, targetId: r.id, label: r.mentor.name })),
      ...mentorship.asMentor
        .filter((r) => r.status === 'completed' && !r.myFeedbackGiven)
        .map((r) => ({ kind: 'mentee' as const, targetId: r.id, label: r.mentee.name })),
    ];

    const upcomingEvents = await Promise.all(
      registrations.map(async (r) => ({
        ...(await this.events.get(r.event.slug, member)),
        registrationStatus: r.status,
      })),
    );
    const completeness = profileCompleteness({ ...member, skills, links });
    return {
      points: member.points,
      level: levelFor(member.points),
      badges: badgesFor({
        joinedAt: member.createdAt,
        profileComplete: completeness === 100,
        eventsAttended,
        postsPublished,
        isMentor: mentorRow?.status === 'approved',
        mentoringReceived,
        feedbackGiven,
      }),
      profileCompleteness: completeness,
      handle,
      upcomingEvents,
      feedbackDue,
      mentorship,
      mentorStatus: mentorRow?.status ?? null,
      recentPoints,
      submittedPosts: posts,
    };
  }

  async overview(): Promise<CommunityOverview> {
    const since = new Date(Date.now() - 30 * DAY_MS);
    const now = new Date();
    const [
      upcoming,
      registrations30d,
      attended,
      endedSeats,
      mentors,
      pendingApplications,
      requests30d,
      completed30d,
      feedback30d,
      feedbackOverview,
      awarded,
      earners,
      topEvents,
      pendingReview,
    ] = await Promise.all([
      this.prisma.event.count({ where: { status: 'published', endsAt: { gte: now } } }),
      this.prisma.eventRegistration.count({
        where: { createdAt: { gte: since }, status: { not: 'cancelled' } },
      }),
      this.prisma.eventRegistration.count({
        where: { status: 'attended', event: { endsAt: { lt: now } } },
      }),
      this.prisma.eventRegistration.count({
        where: {
          status: { in: ['attended', 'registered', 'no_show'] },
          event: { endsAt: { lt: now } },
        },
      }),
      this.prisma.mentorProfile.count({ where: { status: 'approved' } }),
      this.prisma.mentorProfile.count({ where: { status: 'pending' } }),
      this.prisma.mentorshipRequest.count({ where: { createdAt: { gte: since } } }),
      this.prisma.mentorshipRequest.count({ where: { completedAt: { gte: since } } }),
      this.prisma.feedback.aggregate({
        where: { createdAt: { gte: since } },
        _count: { _all: true },
        _avg: { rating: true },
      }),
      this.feedback.overview(),
      this.prisma.pointsEntry.aggregate({
        where: { createdAt: { gte: since } },
        _sum: { points: true },
      }),
      this.prisma.pointsEntry.groupBy({ by: ['memberId'], where: { createdAt: { gte: since } } }),
      this.prisma.trackEvent.groupBy({
        by: ['name'],
        where: { createdAt: { gte: since } },
        _count: { _all: true },
        orderBy: { _count: { name: 'desc' } },
        take: 10,
      }),
      this.prisma.blogPost.count({ where: { status: 'pending' } }),
    ]);
    return {
      events: {
        upcoming,
        registrations30d,
        attendanceRate: endedSeats ? attended / endedSeats : null,
      },
      mentorship: { mentors, pendingApplications, requests30d, completed30d },
      feedback: {
        count30d: feedback30d._count._all,
        averageRating:
          feedback30d._avg.rating === null ? null : Math.round(feedback30d._avg.rating * 10) / 10,
        nps: feedbackOverview.nps,
      },
      points: { awarded30d: awarded._sum.points ?? 0, activeEarners30d: earners.length },
      topTrackEvents: topEvents.map((e) => ({ key: e.name, count: e._count._all })),
      blog: { pendingReview },
    };
  }
}
