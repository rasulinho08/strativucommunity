import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ADMIN_PAGE_SIZE,
  type AdminEvent,
  type EventDetail,
  type EventList,
  type EventRegistrationItem,
  type EventSummary,
  type EventFormat,
  type EventType,
  type RegistrationStatus,
  type eventInputSchema,
  type eventUpdateSchema,
} from '@strativu/shared';
import type { z } from 'zod';
import { slugify, uniqueSlug } from '#/blog/slug.js';
import { ApiException } from '#/common/api.exception.js';
import { PointsService } from '#/gamification/points.service.js';
import { Prisma, type Event, type Member } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';
import { ProfilesService } from '#/profiles/profiles.service.js';
import { CategoriesService } from '#/settings/categories.service.js';

const PAGE = 12;
/** Registrations that hold a seat. */
const SEATED: RegistrationStatus[] = ['registered', 'attended'];

function notFound(): ApiException {
  return new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Event not found.');
}

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly points: PointsService,
    private readonly profiles: ProfilesService,
    private readonly categories: CategoriesService,
  ) {}

  private async counts(eventIds: string[]) {
    await this.categories.load();
    const rows = eventIds.length
      ? await this.prisma.eventRegistration.groupBy({
          by: ['eventId', 'status'],
          where: { eventId: { in: eventIds } },
          _count: { _all: true },
        })
      : [];
    const map = new Map<string, Record<RegistrationStatus, number>>();
    for (const id of eventIds)
      map.set(id, { registered: 0, waitlisted: 0, cancelled: 0, attended: 0, no_show: 0 });
    for (const row of rows) map.get(row.eventId)![row.status] = row._count._all;
    return map;
  }

  private toSummary(event: Event, c: Record<RegistrationStatus, number>): EventSummary {
    return {
      id: event.id,
      slug: event.slug,
      title: event.title,
      summary: event.summary,
      type: event.type as EventType,
      typeName: this.categories.nameOf(event.type),
      format: event.format as EventFormat,
      location: event.location,
      startsAt: event.startsAt.toISOString(),
      endsAt: event.endsAt.toISOString(),
      capacity: event.capacity,
      registered: c.registered + c.attended,
      waitlisted: c.waitlisted,
      registrationOpen:
        event.registrationOpen && event.endsAt > new Date() && event.status === 'published',
      coverImageUrl: event.coverImageUrl,
      language: event.language,
      hostName: event.hostName,
      status: event.status,
    };
  }

  async list(when: 'upcoming' | 'past', page: number): Promise<EventList> {
    const now = new Date();
    const where: Prisma.EventWhereInput = {
      status: { in: ['published', 'cancelled'] },
      ...(when === 'upcoming' ? { endsAt: { gte: now } } : { endsAt: { lt: now } }),
    };
    const [total, rows] = await Promise.all([
      this.prisma.event.count({ where }),
      this.prisma.event.findMany({
        where,
        orderBy: { startsAt: when === 'upcoming' ? 'asc' : 'desc' },
        skip: (page - 1) * PAGE,
        take: PAGE,
      }),
    ]);
    const counts = await this.counts(rows.map((r) => r.id));
    return {
      items: rows.map((row) => this.toSummary(row, counts.get(row.id)!)),
      page,
      pageSize: PAGE,
      total,
      totalPages: Math.max(1, Math.ceil(total / PAGE)),
    };
  }

  private async detail(event: Event, viewer: Member | null): Promise<EventDetail> {
    const [counts, registration, rating, feedback] = await Promise.all([
      this.counts([event.id]),
      viewer
        ? this.prisma.eventRegistration.findUnique({
            where: { eventId_memberId: { eventId: event.id, memberId: viewer.id } },
          })
        : null,
      this.prisma.feedback.aggregate({
        where: { kind: 'event', targetId: event.id },
        _avg: { rating: true },
        _count: { _all: true },
      }),
      viewer
        ? this.prisma.feedback.count({
            where: { kind: 'event', targetId: event.id, authorId: viewer.id },
          })
        : 0,
    ]);
    const seated = registration && SEATED.includes(registration.status);
    return {
      ...this.toSummary(event, counts.get(event.id)!),
      description: event.description,
      onlineUrl: seated || viewer?.role === 'admin' ? event.onlineUrl : null,
      myRegistration: registration
        ? { status: registration.status, createdAt: registration.createdAt.toISOString() }
        : null,
      myFeedbackGiven: feedback > 0,
      rating: rating._avg.rating === null ? null : Math.round(rating._avg.rating * 10) / 10,
      reviews: rating._count._all,
    };
  }

  async get(slug: string, viewer: Member | null): Promise<EventDetail> {
    const event = await this.prisma.event.findUnique({ where: { slug } });
    if (!event || (event.status === 'draft' && viewer?.role !== 'admin')) throw notFound();
    return this.detail(event, viewer);
  }

  /** Register, or join the waitlist when the event is full. */
  async register(slug: string, member: Member): Promise<EventDetail> {
    const event = await this.prisma.event.findUnique({ where: { slug } });
    if (!event || event.status === 'draft') throw notFound();
    if (event.status !== 'published' || !event.registrationOpen || event.endsAt <= new Date()) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'EVENT_CLOSED',
        'Registration for this event is closed.',
      );
    }
    await this.profiles.ensureHandle(member);
    const existing = await this.prisma.eventRegistration.findUnique({
      where: { eventId_memberId: { eventId: event.id, memberId: member.id } },
    });
    if (existing && existing.status !== 'cancelled') return this.detail(event, member);

    const seated = await this.prisma.eventRegistration.count({
      where: { eventId: event.id, status: { in: SEATED } },
    });
    const status: RegistrationStatus =
      event.capacity !== null && seated >= event.capacity ? 'waitlisted' : 'registered';
    await this.prisma.eventRegistration.upsert({
      where: { eventId_memberId: { eventId: event.id, memberId: member.id } },
      create: { eventId: event.id, memberId: member.id, status },
      update: { status, cancelledAt: null },
    });
    if (status === 'registered') await this.points.award(member.id, 'event_registered', event.id);
    return this.detail(event, member);
  }

  /** Cancel; the first person on the waitlist takes the seat. */
  async cancel(slug: string, member: Member): Promise<EventDetail> {
    const event = await this.prisma.event.findUnique({ where: { slug } });
    if (!event) throw notFound();
    const registration = await this.prisma.eventRegistration.findUnique({
      where: { eventId_memberId: { eventId: event.id, memberId: member.id } },
    });
    if (
      registration &&
      (registration.status === 'registered' || registration.status === 'waitlisted')
    ) {
      await this.prisma.eventRegistration.update({
        where: { id: registration.id },
        data: { status: 'cancelled', cancelledAt: new Date() },
      });
      if (registration.status === 'registered') await this.promoteWaitlist(event);
    }
    return this.detail(event, member);
  }

  private async promoteWaitlist(event: Event): Promise<void> {
    if (event.capacity === null) return;
    const seated = await this.prisma.eventRegistration.count({
      where: { eventId: event.id, status: { in: SEATED } },
    });
    if (seated >= event.capacity) return;
    const next = await this.prisma.eventRegistration.findFirst({
      where: { eventId: event.id, status: 'waitlisted' },
      orderBy: { createdAt: 'asc' },
    });
    if (!next) return;
    await this.prisma.eventRegistration.update({
      where: { id: next.id },
      data: { status: 'registered' },
    });
    await this.points.award(next.memberId, 'event_registered', event.id);
  }

  /** iCalendar file so members can add the event to their calendar. */
  async ics(slug: string, siteUrl: string): Promise<string> {
    const event = await this.prisma.event.findUnique({ where: { slug } });
    if (!event || event.status !== 'published') throw notFound();
    const stamp = (d: Date) =>
      d
        .toISOString()
        .replace(/[-:]/g, '')
        .replace(/\.\d{3}/, '');
    const esc = (s: string) =>
      s
        .replace(/\\/g, '\\\\')
        .replace(/\n/g, '\\n')
        .replace(/[,;]/g, (m) => `\\${m}`);
    const url = `${siteUrl.replace(/\/$/, '')}/${event.language}/events/${event.slug}`;
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Strativu Community//Events//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:${event.id}@community.strativu.com`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(event.startsAt)}`,
      `DTEND:${stamp(event.endsAt)}`,
      `SUMMARY:${esc(event.title)}`,
      `DESCRIPTION:${esc(`${event.summary}\n\n${url}`)}`,
      `LOCATION:${esc(event.format === 'online' ? 'Online' : event.location)}`,
      `URL:${url}`,
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n');
  }

  // --- admin ----------------------------------------------------------------------------------

  private async freeSlug(title: string): Promise<string> {
    const base = slugify(title);
    const rows = await this.prisma.event.findMany({
      where: { slug: { startsWith: base } },
      select: { slug: true },
    });
    return uniqueSlug(base, new Set(rows.map((r) => r.slug)));
  }

  private async toAdmin(event: Event, viewer: Member): Promise<AdminEvent> {
    const [detail, counts] = await Promise.all([
      this.detail(event, viewer),
      this.counts([event.id]),
    ]);
    const c = counts.get(event.id)!;
    return {
      ...detail,
      onlineUrl: event.onlineUrl,
      attended: c.attended,
      cancelled: c.cancelled,
      createdAt: event.createdAt.toISOString(),
      updatedAt: event.updatedAt.toISOString(),
    };
  }

  async adminList(page: number): Promise<{
    items: AdminEvent[];
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  }> {
    const [total, rows] = await Promise.all([
      this.prisma.event.count(),
      this.prisma.event.findMany({
        orderBy: { startsAt: 'desc' },
        skip: (page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
      }),
    ]);
    const admin = { id: '', role: 'admin' } as Member;
    return {
      items: await Promise.all(rows.map((row) => this.toAdmin(row, admin))),
      page,
      pageSize: ADMIN_PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
    };
  }

  async adminGet(id: string, viewer: Member): Promise<AdminEvent> {
    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) throw notFound();
    return this.toAdmin(event, viewer);
  }

  async create(input: z.output<typeof eventInputSchema>, actor: Member): Promise<AdminEvent> {
    await this.categories.assertUsable(input.type);
    const slug = input.slug ?? (await this.freeSlug(input.title));
    try {
      const event = await this.prisma.event.create({
        data: {
          ...input,
          slug,
          startsAt: new Date(input.startsAt),
          endsAt: new Date(input.endsAt),
          createdById: actor.id,
        },
      });
      return this.toAdmin(event, actor);
    } catch (error) {
      throw this.translate(error);
    }
  }

  async update(
    id: string,
    input: z.output<typeof eventUpdateSchema>,
    actor: Member,
  ): Promise<AdminEvent> {
    const current = await this.prisma.event.findUnique({ where: { id } });
    if (!current) throw notFound();
    if (input.type && input.type !== current.type) await this.categories.assertUsable(input.type);
    const startsAt = input.startsAt ? new Date(input.startsAt) : current.startsAt;
    const endsAt = input.endsAt ? new Date(input.endsAt) : current.endsAt;
    if (endsAt <= startsAt) {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_FAILED',
        'The end must be after the start.',
        {
          fieldErrors: [
            { path: 'endsAt', message: 'The end must be after the start.', code: 'custom' },
          ],
        },
      );
    }
    const data: Prisma.EventUpdateInput = Object.fromEntries(
      Object.entries({
        ...input,
        startsAt: input.startsAt ? startsAt : undefined,
        endsAt: input.endsAt ? endsAt : undefined,
      }).filter(([, v]) => v !== undefined),
    );
    try {
      const event = await this.prisma.event.update({ where: { id }, data });
      if (input.capacity !== undefined) await this.promoteWaitlist(event);
      return this.toAdmin(event, actor);
    } catch (error) {
      throw this.translate(error);
    }
  }

  async remove(id: string): Promise<string> {
    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) throw notFound();
    await this.prisma.event.delete({ where: { id } });
    return event.title;
  }

  async registrations(id: string): Promise<EventRegistrationItem[]> {
    const rows = await this.prisma.eventRegistration.findMany({
      where: { eventId: id },
      include: {
        member: { select: { id: true, name: true, email: true, handle: true, segment: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((row) => ({
      id: row.id,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      checkedInAt: row.checkedInAt?.toISOString() ?? null,
      member: { ...row.member, handle: row.member.handle ?? '' },
    }));
  }

  /** Check-in (attended), no-show, or put back. Attending earns points. */
  async setRegistration(
    eventId: string,
    registrationId: string,
    status: RegistrationStatus,
  ): Promise<EventRegistrationItem> {
    const row = await this.prisma.eventRegistration.findFirst({
      where: { id: registrationId, eventId },
    });
    if (!row) throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Registration not found.');
    await this.prisma.eventRegistration.update({
      where: { id: row.id },
      data: {
        status,
        checkedInAt: status === 'attended' ? new Date() : null,
        cancelledAt: status === 'cancelled' ? new Date() : null,
      },
    });
    if (status === 'attended') await this.points.award(row.memberId, 'event_attended', eventId);
    return (await this.registrations(eventId)).find((r) => r.id === row.id)!;
  }

  async registrationsCsv(id: string): Promise<string> {
    const rows = await this.registrations(id);
    const cell = (v: string | null) => {
      const t = v ?? '';
      return `"${(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`;
    };
    const lines = rows.map((r) =>
      [r.member.name, r.member.email, r.member.segment, r.status, r.createdAt, r.checkedInAt]
        .map(cell)
        .join(','),
    );
    return `\uFEFF${['name,email,segment,status,registered_at,checked_in_at', ...lines].join('\r\n')}\r\n`;
  }

  private translate(error: unknown): unknown {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return new ApiException(HttpStatus.CONFLICT, 'BLOG_SLUG_EXISTS', 'That address is taken.', {
        fieldErrors: [{ path: 'slug', message: 'That address is taken.', code: 'custom' }],
      });
    }
    return error;
  }
}
