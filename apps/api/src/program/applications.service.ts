import { HttpStatus, Injectable } from '@nestjs/common';
import {
  APPLICATION_STAGES,
  type ApplicationItem,
  type ApplicationList,
  type applicationListQuerySchema,
  type ApplicationRow,
  type ApplicationStage,
  type ImportApplicationsResult,
  type updateApplicationSchema,
} from '@strativu/shared';
import type { z } from 'zod';
import { ApiException } from '#/common/api.exception.js';
import type { MentorshipApplication } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';

const PAGE_SIZE = 25;
const keyOf = (email: string, at: Date) => `${email}|${at.getTime()}`;

/** Applications to the mentorship programme, imported from the Google Form's responses. */
@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Safe to repeat: a response already stored keeps its stage and note. */
  async import(rows: ApplicationRow[]): Promise<ImportApplicationsResult> {
    const known = await this.prisma.mentorshipApplication.findMany({
      where: { email: { in: rows.map((r) => r.email) } },
      select: { email: true, submittedAt: true },
    });
    const seen = new Set(known.map((k) => keyOf(k.email, k.submittedAt)));
    const fresh = rows
      .map((r) => ({ ...r, submittedAt: new Date(r.submittedAt) }))
      .filter((r) => {
        const key = keyOf(r.email, r.submittedAt);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    if (fresh.length) await this.prisma.mentorshipApplication.createMany({ data: fresh });
    return { created: fresh.length, skipped: rows.length - fresh.length };
  }

  async list(query: z.output<typeof applicationListQuerySchema>): Promise<ApplicationList> {
    const where = query.stage ? { stage: query.stage } : {};
    const [groups, total, rows] = await Promise.all([
      this.prisma.mentorshipApplication.groupBy({ by: ['stage'], _count: { _all: true } }),
      this.prisma.mentorshipApplication.count({ where }),
      this.prisma.mentorshipApplication.findMany({
        where,
        orderBy: { submittedAt: 'desc' },
        skip: (query.page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);
    const members = await this.prisma.member.findMany({
      where: { email: { in: rows.map((r) => r.email) } },
      select: { id: true, email: true },
    });
    const memberByEmail = new Map(members.map((m) => [m.email, m.id]));
    const count = new Map(groups.map((g) => [g.stage, g._count._all]));
    return {
      items: rows.map((r) => this.item(r, memberByEmail.get(r.email) ?? null)),
      counts: Object.fromEntries(
        APPLICATION_STAGES.map((stage) => [stage, count.get(stage) ?? 0]),
      ) as Record<ApplicationStage, number>,
      page: query.page,
      pageSize: PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    };
  }

  async update(
    id: string,
    data: z.output<typeof updateApplicationSchema>,
  ): Promise<MentorshipApplication> {
    await this.require(id);
    return this.prisma.mentorshipApplication.update({ where: { id }, data });
  }

  async remove(id: string): Promise<MentorshipApplication> {
    await this.require(id);
    return this.prisma.mentorshipApplication.delete({ where: { id } });
  }

  private async require(id: string): Promise<void> {
    if (!(await this.prisma.mentorshipApplication.findUnique({ where: { id } })))
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Application not found.');
  }

  private item(r: MentorshipApplication, memberId: string | null): ApplicationItem {
    return {
      id: r.id,
      submittedAt: r.submittedAt.toISOString(),
      name: r.name,
      email: r.email,
      phone: r.phone,
      linkedin: r.linkedin,
      answers: r.answers as { q: string; a: string }[],
      stage: r.stage as ApplicationStage,
      note: r.note,
      memberId,
    };
  }
}
