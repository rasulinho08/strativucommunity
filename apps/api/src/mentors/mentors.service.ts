import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ADMIN_PAGE_SIZE,
  MEMBERS_PAGE_SIZE,
  type AdminMentorDetail,
  type MentorCard,
  type MentorCardList,
  type MentorProfile,
  type MentorshipRequest,
  type adminMentorCreateSchema,
  type adminMentorUpdateSchema,
  type adminMentorsQuerySchema,
  type mentorApplicationSchema,
  type mentorsQuerySchema,
  type mentorshipActionSchema,
  type mentorshipRequestSchema,
} from '@strativu/shared';
import type { z } from 'zod';
import { ApiException } from '#/common/api.exception.js';
import { AppConfigService } from '#/config/app-config.service.js';
import { PointsService } from '#/gamification/points.service.js';
import type { Member, Prisma } from '#/generated/prisma/client.js';
import { MailService } from '#/mail/mail.service.js';
import { emailLayout, escapeHtml } from '#/mail/templates.js';
import { PrismaService } from '#/prisma/prisma.service.js';
import { asLinks } from '#/profiles/profile.utils.js';
import { ProfilesService, toMemberCard } from '#/profiles/profiles.service.js';

type RequestRow = Prisma.MentorshipRequestGetPayload<{
  include: {
    mentor: { select: { id: true; name: true; handle: true } };
    mentee: { select: { id: true; name: true; handle: true } };
  };
}>;

const include = {
  mentor: { select: { id: true, name: true, handle: true } },
  mentee: { select: { id: true, name: true, handle: true } },
} as const;

function invalid(message: string): ApiException {
  return new ApiException(HttpStatus.CONFLICT, 'MENTORSHIP_ACTION_INVALID', message);
}

@Injectable()
export class MentorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profiles: ProfilesService,
    private readonly points: PointsService,
    private readonly mail: MailService,
    private readonly config: AppConfigService,
  ) {}

  // --- mentor profiles --------------------------------------------------------------------

  async apply(
    member: Member,
    input: z.output<typeof mentorApplicationSchema>,
  ): Promise<MentorProfile> {
    await this.profiles.ensureHandle(member);
    const existing = await this.prisma.mentorProfile.findUnique({ where: { memberId: member.id } });
    if (existing && existing.status !== 'rejected') {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'MENTOR_APPLICATION_EXISTS',
        'You have already applied.',
      );
    }
    const data = {
      ...input,
      expertise: input.expertise,
      formats: input.formats,
      languages: input.languages,
    };
    const row = existing
      ? await this.prisma.mentorProfile.update({
          where: { memberId: member.id },
          data: { ...data, status: 'pending', decidedAt: null },
        })
      : await this.prisma.mentorProfile.create({ data: { ...data, memberId: member.id } });
    return this.profiles.mentorWithStats(row);
  }

  async updateOwn(
    member: Member,
    input: z.output<typeof mentorApplicationSchema>,
  ): Promise<MentorProfile> {
    const existing = await this.prisma.mentorProfile.findUnique({ where: { memberId: member.id } });
    if (!existing) throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'No mentor profile.');
    const row = await this.prisma.mentorProfile.update({
      where: { memberId: member.id },
      data: input,
    });
    return this.profiles.mentorWithStats(row);
  }

  async own(member: Member): Promise<MentorProfile | null> {
    const row = await this.prisma.mentorProfile.findUnique({ where: { memberId: member.id } });
    return row ? this.profiles.mentorWithStats(row) : null;
  }

  async list(
    query: z.output<typeof mentorsQuerySchema>,
    viewer: Member | null,
  ): Promise<MentorCardList> {
    const where: Prisma.MemberWhereInput = {
      handle: { not: null },
      visibility: viewer ? { in: ['public', 'members'] } : 'public',
      mentorProfile: { status: 'approved' },
      ...(query.q
        ? { OR: [{ name: { contains: query.q } }, { headline: { contains: query.q } }] }
        : {}),
    };
    const rows = await this.prisma.member.findMany({ where, include: { mentorProfile: true } });
    const filtered = query.expertise
      ? rows.filter((row) =>
          (row.mentorProfile?.expertise as string[] | null)?.some(
            (tag) => tag.toLowerCase() === query.expertise!.toLowerCase(),
          ),
        )
      : rows;
    const cards: MentorCard[] = await Promise.all(
      filtered.map(async (row) => ({
        ...toMemberCard(row, true),
        mentor: await this.profiles.mentorWithStats(row.mentorProfile!),
      })),
    );
    // Featured first (admin order), then accepting, most sessions, best rated.
    cards.sort(
      (a, b) =>
        Number(b.mentor.featured) - Number(a.mentor.featured) ||
        a.mentor.sortOrder - b.mentor.sortOrder ||
        Number(b.mentor.acceptingRequests) - Number(a.mentor.acceptingRequests) ||
        b.mentor.sessionsCompleted - a.mentor.sessionsCompleted ||
        (b.mentor.rating ?? 0) - (a.mentor.rating ?? 0),
    );
    const start = (query.page - 1) * MEMBERS_PAGE_SIZE;
    return {
      items: cards.slice(start, start + MEMBERS_PAGE_SIZE),
      page: query.page,
      pageSize: MEMBERS_PAGE_SIZE,
      total: cards.length,
      totalPages: Math.max(1, Math.ceil(cards.length / MEMBERS_PAGE_SIZE)),
    };
  }

  // --- admin --------------------------------------------------------------------------------

  async adminList(query: z.output<typeof adminMentorsQuerySchema>): Promise<MentorCardList> {
    const where: Prisma.MentorProfileWhereInput = query.status ? { status: query.status } : {};
    const [total, rows] = await Promise.all([
      this.prisma.mentorProfile.count({ where }),
      this.prisma.mentorProfile.findMany({
        where,
        include: { member: true },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
      }),
    ]);
    const items = await Promise.all(
      rows.map(async (row) => ({
        ...toMemberCard(row.member, row.status === 'approved'),
        mentor: await this.profiles.mentorWithStats(row),
      })),
    );
    return {
      items,
      page: query.page,
      pageSize: ADMIN_PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
    };
  }

  async decide(
    memberId: string,
    change: { status?: 'approved' | 'rejected' | 'paused'; featured?: boolean; sortOrder?: number },
  ): Promise<{ email: string; profile: MentorProfile }> {
    const row = await this.prisma.mentorProfile.findUnique({
      where: { memberId },
      include: { member: true },
    });
    if (!row)
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Mentor application not found.');
    const updated = await this.prisma.mentorProfile.update({
      where: { memberId },
      data: {
        ...(change.status ? { status: change.status, decidedAt: new Date() } : {}),
        ...(change.featured !== undefined ? { featured: change.featured } : {}),
        ...(change.sortOrder !== undefined ? { sortOrder: change.sortOrder } : {}),
      },
    });
    return { email: row.member.email, profile: await this.profiles.mentorWithStats(updated) };
  }

  async adminGet(memberId: string): Promise<AdminMentorDetail> {
    const member = await this.prisma.member.findUnique({
      where: { id: memberId },
      include: { mentorProfile: true },
    });
    if (!member?.mentorProfile)
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Mentor not found.');
    return {
      memberId: member.id,
      name: member.name,
      email: member.email,
      handle: member.handle ?? '',
      headline: member.headline,
      linkedin: asLinks(member.links).linkedin,
      hasAccount: member.passwordHash !== null,
      mentor: await this.profiles.mentorWithStats(member.mentorProfile),
    };
  }

  /**
   * Adds a mentor on their behalf. A new email gets a member row without a password (it can't
   * sign in); an existing member keeps their own name and gets the mentor profile attached.
   */
  async adminCreate(input: z.output<typeof adminMentorCreateSchema>): Promise<AdminMentorDetail> {
    const { name, email, consent: _consent, headline, linkedin, ...profile } = input;
    const found = await this.prisma.member.findUnique({
      where: { email },
      include: { mentorProfile: true },
    });
    if (found?.mentorProfile)
      throw new ApiException(
        HttpStatus.CONFLICT,
        'MENTOR_APPLICATION_EXISTS',
        'This person is already in the mentor list.',
      );
    const mentorProfile = { create: { ...profile, decidedAt: new Date() } };
    const member = found
      ? await this.prisma.member.update({
          where: { id: found.id },
          data: {
            mentorProfile,
            ...(headline ? { headline } : {}),
            ...(linkedin ? { links: { ...asLinks(found.links), linkedin } } : {}),
          },
        })
      : await this.prisma.member.create({
          data: {
            name,
            email,
            segment: 'mentor',
            interests: [],
            language: input.languages[0] ?? 'az',
            consentAt: new Date(),
            headline,
            links: { linkedin, github: null, website: null, x: null },
            mentorProfile,
          },
        });
    await this.profiles.ensureHandle(member);
    return this.adminGet(member.id);
  }

  async adminUpdate(
    memberId: string,
    input: z.output<typeof adminMentorUpdateSchema>,
  ): Promise<AdminMentorDetail> {
    const before = await this.prisma.member.findUnique({
      where: { id: memberId },
      include: { mentorProfile: true },
    });
    if (!before?.mentorProfile)
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Mentor not found.');
    const { headline, linkedin, ...profile } = input;
    await this.prisma.member.update({
      where: { id: memberId },
      data: {
        headline,
        links: { ...asLinks(before.links), linkedin },
        mentorProfile: {
          update: {
            ...profile,
            ...(profile.status !== before.mentorProfile.status ? { decidedAt: new Date() } : {}),
          },
        },
      },
    });
    return this.adminGet(memberId);
  }

  // --- mentorship requests ------------------------------------------------------------------

  async request(
    mentee: Member,
    input: z.output<typeof mentorshipRequestSchema>,
  ): Promise<MentorshipRequest> {
    if (input.mentorId === mentee.id) throw invalid('You cannot request yourself.');
    const mentorRow = await this.prisma.mentorProfile.findUnique({
      where: { memberId: input.mentorId },
      include: { member: true },
    });
    const profile = mentorRow ? await this.profiles.mentorWithStats(mentorRow) : null;
    if (!mentorRow || !profile?.acceptingRequests) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'MENTOR_UNAVAILABLE',
        'This mentor is not taking requests right now.',
      );
    }
    const open = await this.prisma.mentorshipRequest.count({
      where: {
        mentorId: input.mentorId,
        menteeId: mentee.id,
        status: { in: ['pending', 'accepted'] },
      },
    });
    if (open > 0) throw invalid('You already have an open request with this mentor.');
    await this.profiles.ensureHandle(mentee);
    const row = await this.prisma.mentorshipRequest.create({
      data: {
        mentorId: input.mentorId,
        menteeId: mentee.id,
        topic: input.topic,
        message: input.message,
      },
      include,
    });
    void this.notify(mentorRow.member.email, mentorRow.member.language, 'newRequest', row);
    return this.toRequest(row, mentee.id);
  }

  async mine(
    member: Member,
  ): Promise<{ asMentee: MentorshipRequest[]; asMentor: MentorshipRequest[] }> {
    const [asMentee, asMentor] = await Promise.all([
      this.prisma.mentorshipRequest.findMany({
        where: { menteeId: member.id },
        include,
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      this.prisma.mentorshipRequest.findMany({
        where: { mentorId: member.id },
        include,
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
    ]);
    return {
      asMentee: await Promise.all(asMentee.map((r) => this.toRequest(r, member.id))),
      asMentor: await Promise.all(asMentor.map((r) => this.toRequest(r, member.id))),
    };
  }

  async act(
    member: Member,
    id: string,
    input: z.output<typeof mentorshipActionSchema>,
  ): Promise<MentorshipRequest> {
    const row = await this.prisma.mentorshipRequest.findUnique({ where: { id }, include });
    if (!row || (row.mentorId !== member.id && row.menteeId !== member.id)) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Request not found.');
    }
    const isMentor = row.mentorId === member.id;
    const now = new Date();
    let data: Prisma.MentorshipRequestUpdateInput;
    switch (input.action) {
      case 'accept':
      case 'decline':
        if (!isMentor || row.status !== 'pending')
          throw invalid('Only the mentor can answer a pending request.');
        data = {
          status: input.action === 'accept' ? 'accepted' : 'declined',
          respondedAt: now,
          note: input.note ?? null,
          scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : null,
        };
        break;
      case 'complete':
        if (row.status !== 'accepted') throw invalid('Only an accepted request can be completed.');
        data = { status: 'completed', completedAt: now };
        break;
      case 'cancel':
        if (isMentor || !['pending', 'accepted'].includes(row.status))
          throw invalid('Only the mentee can cancel an open request.');
        data = { status: 'cancelled' };
        break;
    }
    const updated = await this.prisma.mentorshipRequest.update({ where: { id }, data, include });
    if (input.action === 'complete') {
      await Promise.all([
        this.points.award(row.menteeId, 'mentorship_completed', id),
        this.points.award(row.mentorId, 'mentor_session_given', id),
      ]);
    }
    if (input.action === 'accept' || input.action === 'decline') {
      const mentee = await this.prisma.member.findUnique({
        where: { id: row.menteeId },
        select: { email: true, language: true },
      });
      if (mentee)
        void this.notify(
          mentee.email,
          mentee.language,
          input.action === 'accept' ? 'accepted' : 'declined',
          updated,
        );
    }
    return this.toRequest(updated, member.id);
  }

  private async toRequest(row: RequestRow, viewerId: string): Promise<MentorshipRequest> {
    const kind = row.mentorId === viewerId ? 'mentee' : 'mentor';
    const given = await this.prisma.feedback.count({
      where: { authorId: viewerId, kind, targetId: row.id },
    });
    return {
      id: row.id,
      status: row.status,
      topic: row.topic,
      message: row.message,
      note: row.note,
      scheduledFor: row.scheduledFor?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      respondedAt: row.respondedAt?.toISOString() ?? null,
      completedAt: row.completedAt?.toISOString() ?? null,
      mentor: { id: row.mentor.id, name: row.mentor.name, handle: row.mentor.handle ?? '' },
      mentee: { id: row.mentee.id, name: row.mentee.name, handle: row.mentee.handle ?? '' },
      myFeedbackGiven: given > 0,
    };
  }

  /** Short notification emails; skipped silently when mail is not configured. */
  private async notify(
    to: string,
    language: 'az' | 'en',
    kind: 'newRequest' | 'accepted' | 'declined',
    row: RequestRow,
  ): Promise<void> {
    if (!this.mail.configured) return;
    const site = this.config.get('PUBLIC_SITE_URL').replace(/\/$/, '');
    const copy = {
      az: {
        newRequest: [`${row.mentee.name} sizdən mentorluq istəyir`, `Mövzu: ${row.topic}`],
        accepted: [`${row.mentor.name} mentorluq sorğunuzu qəbul etdi`, row.note ?? ''],
        declined: [`${row.mentor.name} hazırda sorğunuzu qəbul edə bilmir`, row.note ?? ''],
        open: 'Panelə keçin',
      },
      en: {
        newRequest: [`${row.mentee.name} asked you for mentoring`, `Topic: ${row.topic}`],
        accepted: [`${row.mentor.name} accepted your mentoring request`, row.note ?? ''],
        declined: [`${row.mentor.name} can't take your request right now`, row.note ?? ''],
        open: 'Open your dashboard',
      },
    }[language];
    const [subject = '', line = ''] = copy[kind];
    const url = `${site}/${language}/dashboard`;
    await this.mail.trySend({
      to,
      subject,
      html: emailLayout({
        language,
        siteUrl: site,
        bodyHtml: `<h1 style="margin:0 0 12px;font-size:20px">${escapeHtml(subject)}</h1>${line ? `<p>${escapeHtml(line)}</p>` : ''}<p><a href="${url}" style="color:#0a6fe0">${copy.open}</a></p>`,
      }),
      text: `${subject}\n\n${line}\n\n${url}\n`,
    });
  }
}
