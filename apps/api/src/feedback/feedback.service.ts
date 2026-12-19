import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ADMIN_PAGE_SIZE,
  FEEDBACK_KINDS,
  type FeedbackItem,
  type FeedbackKind,
  type FeedbackList,
  type FeedbackOverview,
  type adminFeedbackQuerySchema,
  type feedbackInputSchema,
} from '@strativu/shared';
import type { z } from 'zod';
import { ApiException } from '#/common/api.exception.js';
import { PointsService } from '#/gamification/points.service.js';
import { Prisma, type Member } from '#/generated/prisma/client.js';
import { asStrings } from '#/profiles/profile.utils.js';
import { PrismaService } from '#/prisma/prisma.service.js';

function notAllowed(message: string): ApiException {
  return new ApiException(HttpStatus.FORBIDDEN, 'FEEDBACK_NOT_ALLOWED', message);
}

@Injectable()
export class FeedbackService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly points: PointsService,
  ) {}

  /**
   * Only people who took part can rate: event attendees (or registrants after the event ended),
   * the mentee or mentor of a completed session. Platform feedback once a month.
   */
  async create(author: Member, input: z.output<typeof feedbackInputSchema>): Promise<FeedbackItem> {
    let subjectId: string | null = null;
    let targetId = input.targetId ?? '';
    if (input.kind === 'event') {
      const registration = await this.prisma.eventRegistration.findUnique({
        where: { eventId_memberId: { eventId: targetId, memberId: author.id } },
        include: { event: { select: { endsAt: true } } },
      });
      const ok =
        registration &&
        (registration.status === 'attended' ||
          (registration.status === 'registered' && registration.event.endsAt <= new Date()));
      if (!ok) throw notAllowed('Only people who took part in the event can rate it.');
    } else if (input.kind === 'mentor' || input.kind === 'mentee') {
      const request = await this.prisma.mentorshipRequest.findUnique({ where: { id: targetId } });
      const isMentee = request?.menteeId === author.id;
      const isMentor = request?.mentorId === author.id;
      if (
        !request ||
        request.status !== 'completed' ||
        (input.kind === 'mentor' ? !isMentee : !isMentor)
      ) {
        throw notAllowed(
          'Feedback is possible after a completed session, by its mentee or mentor.',
        );
      }
      subjectId = input.kind === 'mentor' ? request.mentorId : request.menteeId;
    } else {
      targetId = new Date().toISOString().slice(0, 7); // one platform answer per month
    }

    try {
      const row = await this.prisma.feedback.create({
        data: {
          kind: input.kind,
          authorId: author.id,
          subjectId,
          targetId,
          rating: input.rating,
          nps: input.kind === 'platform' ? (input.nps ?? null) : null,
          comment: input.comment,
          tags: input.tags,
          anonymous: input.anonymous,
        },
        include: { author: { select: { id: true, name: true } } },
      });
      await this.points.award(author.id, 'feedback_given', row.id);
      return this.toItem(row, null);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'FEEDBACK_EXISTS',
          'You have already left feedback for this.',
        );
      }
      throw error;
    }
  }

  private toItem(
    row: Prisma.FeedbackGetPayload<{ include: { author: { select: { id: true; name: true } } } }>,
    target: { id: string; label: string } | null,
  ): FeedbackItem {
    return {
      id: row.id,
      kind: row.kind,
      rating: row.rating,
      nps: row.nps,
      comment: row.comment,
      tags: asStrings(row.tags),
      anonymous: row.anonymous,
      createdAt: row.createdAt.toISOString(),
      author: row.author ? { id: row.author.id, name: row.author.name } : null,
      target,
    };
  }

  async list(query: z.output<typeof adminFeedbackQuerySchema>): Promise<FeedbackList> {
    const where: Prisma.FeedbackWhereInput = {
      ...(query.kind ? { kind: query.kind } : {}),
      ...(query.maxRating ? { rating: { lte: query.maxRating } } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.feedback.count({ where }),
      this.prisma.feedback.findMany({
        where,
        include: {
          author: { select: { id: true, name: true } },
          subject: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
      }),
    ]);
    const eventIds = rows.filter((r) => r.kind === 'event').map((r) => r.targetId);
    const events = eventIds.length
      ? await this.prisma.event.findMany({
          where: { id: { in: eventIds } },
          select: { id: true, title: true },
        })
      : [];
    const titles = new Map(events.map((e) => [e.id, e.title]));
    return {
      items: rows.map((row) =>
        this.toItem(
          row,
          row.kind === 'event'
            ? { id: row.targetId, label: titles.get(row.targetId) ?? '—' }
            : row.subject
              ? { id: row.subjectId ?? '', label: row.subject.name }
              : null,
        ),
      ),
      page: query.page,
      pageSize: ADMIN_PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
    };
  }

  async overview(): Promise<FeedbackOverview> {
    const grouped = await this.prisma.feedback.groupBy({
      by: ['kind', 'rating'],
      _count: { _all: true },
    });
    const summaries = FEEDBACK_KINDS.map((kind: FeedbackKind) => {
      const distribution: [number, number, number, number, number] = [0, 0, 0, 0, 0];
      for (const row of grouped)
        if (row.kind === kind && row.rating >= 1 && row.rating <= 5)
          distribution[row.rating - 1] = row._count._all;
      const count = distribution.reduce((a, b) => a + b, 0);
      const sum = distribution.reduce((a, b, i) => a + b * (i + 1), 0);
      return {
        kind,
        count,
        average: count ? Math.round((sum / count) * 10) / 10 : null,
        distribution,
      };
    });
    const nps = await this.prisma.feedback.findMany({
      where: { kind: 'platform', nps: { not: null } },
      select: { nps: true },
    });
    const promoters = nps.filter((r) => (r.nps ?? 0) >= 9).length;
    const detractors = nps.filter((r) => (r.nps ?? 0) <= 6).length;
    return {
      summaries,
      nps: nps.length ? Math.round(((promoters - detractors) / nps.length) * 100) : null,
      npsResponses: nps.length,
    };
  }
}
