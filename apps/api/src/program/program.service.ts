import { HttpStatus, Injectable } from '@nestjs/common';
import {
  type AdminProgramOverview,
  type adminProgramListQuerySchema,
  type bookingInputSchema,
  type MentorBookingList,
  type MentorCard,
  type MentorPage,
  type ProgramOverview,
  type SessionFeedbackList,
  type sessionFeedbackSchema,
} from '@strativu/shared';
import type { z } from 'zod';
import { ApiException } from '#/common/api.exception.js';
import type { Member, MentorProfile, Prisma } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';
import { toMemberCard } from '#/profiles/profiles.service.js';
import { ProfilesService } from '#/profiles/profiles.service.js';
import { asLinks } from '#/profiles/profile.utils.js';
import { SettingsService } from '#/settings/settings.service.js';

const PAGE_SIZE = 25;
const round = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);
const notFound = () => new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Mentor not found.');

/** Strativu Mentorship Program: mentor pages with Calendly, bookings and post-session feedback. */
@Injectable()
export class ProgramService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profiles: ProfilesService,
    private readonly settings: SettingsService,
  ) {}

  private async card(
    member: Member & { mentorProfile: MentorProfile | null },
  ): Promise<MentorCard> {
    return {
      ...toMemberCard(member, true),
      mentor: await this.profiles.mentorWithStats(member.mentorProfile!),
    };
  }

  /** Approved mentors are public in the programme: applying says the mentor page is public. */
  async overview(): Promise<ProgramOverview> {
    const [settings, rows, bookings, rating] = await Promise.all([
      this.settings.get('mentorship'),
      this.prisma.member.findMany({
        where: { handle: { not: null }, mentorProfile: { status: 'approved' } },
        include: { mentorProfile: true },
      }),
      this.prisma.mentorBooking.count(),
      this.prisma.mentorSessionFeedback.aggregate({
        _avg: { rating: true },
        _count: { _all: true },
      }),
    ]);
    const mentors = await Promise.all(rows.map((row) => this.card(row)));
    mentors.sort(
      (a, b) =>
        Number(b.mentor.featured) - Number(a.mentor.featured) ||
        a.mentor.sortOrder - b.mentor.sortOrder ||
        b.mentor.bookings - a.mentor.bookings,
    );
    return {
      settings,
      mentors,
      stats: {
        mentors: mentors.length,
        bookings,
        rating: round(rating._avg.rating),
        reviews: rating._count._all,
      },
    };
  }

  private async approvedByHandle(handle: string) {
    const member = await this.prisma.member.findUnique({
      where: { handle },
      include: { mentorProfile: true },
    });
    if (!member?.mentorProfile || member.mentorProfile.status !== 'approved') throw notFound();
    return member;
  }

  async mentor(handle: string): Promise<MentorPage> {
    const member = await this.approvedByHandle(handle);
    return { ...(await this.card(member)), memberBio: member.bio, links: asLinks(member.links) };
  }

  async book(
    input: z.output<typeof bookingInputSchema>,
    viewer: Member | null,
  ): Promise<{ ok: true }> {
    const settings = await this.settings.get('mentorship');
    if (settings.status !== 'open') {
      throw new ApiException(HttpStatus.CONFLICT, 'PROGRAM_CLOSED', 'Booking is closed right now.');
    }
    const member = await this.approvedByHandle(input.mentorHandle);
    // The Calendly embed can report the same booking twice (reloads); keep one row per invitee.
    if (input.inviteeUri) {
      const dup = await this.prisma.mentorBooking.findFirst({
        where: { inviteeUri: input.inviteeUri },
      });
      if (dup) return { ok: true };
    }
    await this.prisma.mentorBooking.create({
      data: {
        mentorId: member.id,
        memberId: viewer?.id ?? null,
        topic: input.topic,
        eventUri: input.eventUri,
        inviteeUri: input.inviteeUri,
        source: input.source.toLowerCase(),
      },
    });
    return { ok: true };
  }

  async feedback(
    input: z.output<typeof sessionFeedbackSchema>,
    viewer: Member | null,
  ): Promise<{ ok: true }> {
    const settings = await this.settings.get('mentorship');
    if (!settings.feedbackEnabled) {
      throw new ApiException(HttpStatus.CONFLICT, 'PROGRAM_CLOSED', 'Feedback is closed.');
    }
    const member = await this.approvedByHandle(input.mentorHandle);
    await this.prisma.mentorSessionFeedback.create({
      data: {
        mentorId: member.id,
        memberId: viewer?.id ?? null,
        name: input.name || viewer?.name || '',
        email: input.email ?? viewer?.email ?? '',
        rating: input.rating,
        recommend: input.recommend,
        comment: input.comment,
      },
    });
    return { ok: true };
  }

  // --- admin --------------------------------------------------------------------------------

  async adminOverview(): Promise<AdminProgramOverview> {
    const since = new Date(Date.now() - 30 * 86_400_000);
    const [
      bookings30d,
      bookingsTotal,
      fb,
      recommend,
      recommendYes,
      sources,
      byMentorRows,
      mentors,
    ] = await Promise.all([
      this.prisma.mentorBooking.count({ where: { createdAt: { gte: since } } }),
      this.prisma.mentorBooking.count(),
      this.prisma.mentorSessionFeedback.aggregate({
        _avg: { rating: true },
        _count: { _all: true },
      }),
      this.prisma.mentorSessionFeedback.count({ where: { recommend: { not: null } } }),
      this.prisma.mentorSessionFeedback.count({ where: { recommend: true } }),
      this.prisma.mentorBooking.groupBy({ by: ['source'], _count: { _all: true } }),
      this.prisma.mentorBooking.groupBy({ by: ['mentorId'], _count: { _all: true } }),
      this.prisma.member.findMany({
        where: { mentorProfile: { status: 'approved' } },
        select: { id: true, name: true, handle: true },
      }),
    ]);
    const ratings = await this.prisma.mentorSessionFeedback.groupBy({
      by: ['mentorId'],
      _avg: { rating: true },
    });
    const bookingsBy = new Map(byMentorRows.map((r) => [r.mentorId, r._count._all]));
    const ratingBy = new Map(ratings.map((r) => [r.mentorId, round(r._avg.rating)]));
    return {
      bookings30d,
      bookingsTotal,
      feedbackTotal: fb._count._all,
      averageRating: round(fb._avg.rating),
      recommendRate: recommend ? Math.round((recommendYes / recommend) * 100) / 100 : null,
      bySource: sources
        .map((s) => ({ label: s.source || 'direct', count: s._count._all }))
        .sort((a, b) => b.count - a.count),
      byMentor: mentors
        .map((m) => ({
          name: m.name,
          handle: m.handle ?? '',
          bookings: bookingsBy.get(m.id) ?? 0,
          rating: ratingBy.get(m.id) ?? null,
        }))
        .sort((a, b) => b.bookings - a.bookings),
    };
  }

  private async mentorFilter(handle?: string): Promise<{ mentorId?: string }> {
    if (!handle) return {};
    const m = await this.prisma.member.findUnique({ where: { handle }, select: { id: true } });
    return { mentorId: m?.id ?? '00000000-0000-0000-0000-000000000000' };
  }

  async bookings(query: z.output<typeof adminProgramListQuerySchema>): Promise<MentorBookingList> {
    const where: Prisma.MentorBookingWhereInput = await this.mentorFilter(query.mentor);
    const [total, rows] = await Promise.all([
      this.prisma.mentorBooking.count({ where }),
      this.prisma.mentorBooking.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        include: {
          mentor: { include: { member: { select: { name: true, handle: true } } } },
          member: { select: { id: true, name: true, email: true } },
        },
      }),
    ]);
    return {
      items: rows.map((r) => ({
        id: r.id,
        createdAt: r.createdAt.toISOString(),
        mentor: { name: r.mentor.member.name, handle: r.mentor.member.handle ?? '' },
        member: r.member,
        topic: r.topic,
        source: r.source,
        eventUri: r.eventUri,
      })),
      page: query.page,
      pageSize: PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    };
  }

  async feedbackList(
    query: z.output<typeof adminProgramListQuerySchema>,
  ): Promise<SessionFeedbackList> {
    const where: Prisma.MentorSessionFeedbackWhereInput = await this.mentorFilter(query.mentor);
    const [total, rows] = await Promise.all([
      this.prisma.mentorSessionFeedback.count({ where }),
      this.prisma.mentorSessionFeedback.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        include: { mentor: { include: { member: { select: { name: true, handle: true } } } } },
      }),
    ]);
    return {
      items: rows.map((r) => ({
        id: r.id,
        createdAt: r.createdAt.toISOString(),
        mentor: { name: r.mentor.member.name, handle: r.mentor.member.handle ?? '' },
        name: r.name,
        email: r.email,
        memberId: r.memberId,
        rating: r.rating,
        recommend: r.recommend,
        comment: r.comment,
      })),
      page: query.page,
      pageSize: PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    };
  }
}
