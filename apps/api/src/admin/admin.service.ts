import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ADMIN_PAGE_SIZE,
  JOURNEY_STAGES,
  MEMBER_SEGMENTS,
  type AdminMember,
  type AdminStats,
  type AdminUpdateMemberInput,
  type JourneyStage,
  type MemberSegment,
  type Paginated,
} from '@strativu/shared';
import { ApiException } from '#/common/api.exception.js';
import { AppConfigService } from '#/config/app-config.service.js';
import type { Member, Prisma } from '#/generated/prisma/client.js';
import { toAdminMember } from '#/members/members.service.js';
import { PrismaService } from '#/prisma/prisma.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface MembersFilter {
  q?: string;
  segment?: MemberSegment;
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
  ) {}

  async stats(): Promise<AdminStats> {
    const now = Date.now();
    const [totalMembers, newLast7Days, newLast30Days, bySegment, byStage] = await Promise.all([
      this.prisma.member.count(),
      this.prisma.member.count({ where: { createdAt: { gte: new Date(now - 7 * DAY_MS) } } }),
      this.prisma.member.count({ where: { createdAt: { gte: new Date(now - 30 * DAY_MS) } } }),
      this.prisma.member.groupBy({ by: ['segment'], _count: { _all: true } }),
      this.prisma.member.groupBy({ by: ['journeyStage'], _count: { _all: true } }),
    ]);

    const segments = Object.fromEntries(MEMBER_SEGMENTS.map((s) => [s, 0])) as Record<
      MemberSegment,
      number
    >;
    for (const row of bySegment) segments[row.segment] = row._count._all;
    const stages = Object.fromEntries(JOURNEY_STAGES.map((s) => [s, 0])) as Record<
      JourneyStage,
      number
    >;
    for (const row of byStage) stages[row.journeyStage] = row._count._all;

    return {
      totalMembers,
      newLast7Days,
      newLast30Days,
      bySegment: segments,
      byJourneyStage: stages,
    };
  }

  async list(filter: MembersFilter & { page: number }): Promise<Paginated<AdminMember>> {
    const where = this.where(filter);
    const [total, rows] = await Promise.all([
      this.prisma.member.count({ where }),
      this.prisma.member.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (filter.page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
      }),
    ]);
    return {
      items: rows.map(toAdminMember),
      page: filter.page,
      pageSize: ADMIN_PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
    };
  }

  async get(id: string): Promise<AdminMember> {
    return toAdminMember(await this.find(id));
  }

  async update(id: string, input: AdminUpdateMemberInput): Promise<AdminMember> {
    const member = await this.find(id);
    if (input.role === 'member' && member.role === 'admin') await this.assertNotLastAdmin();
    const updated = await this.prisma.member.update({
      where: { id },
      data: {
        ...(input.journeyStage ? { journeyStage: input.journeyStage } : {}),
        ...(input.role ? { role: input.role } : {}),
      },
    });
    return toAdminMember(updated);
  }

  async remove(id: string): Promise<void> {
    const member = await this.find(id);
    if (member.role === 'admin') await this.assertNotLastAdmin();
    await this.prisma.member.delete({ where: { id } });
  }

  /** All members matching the filter as CSV (UTF-8 with BOM so Excel shows ə, ş, ğ correctly). */
  async exportCsv(filter: MembersFilter): Promise<string> {
    const rows = await this.prisma.member.findMany({
      where: this.where(filter),
      orderBy: { createdAt: 'desc' },
    });
    const header = [
      'id',
      'name',
      'email',
      'segment',
      'interests',
      'language',
      'journey_stage',
      'role',
      'created_at',
      'consent_at',
      'last_login_at',
      'utm_source',
      'utm_medium',
      'utm_campaign',
    ];
    const lines = rows
      .map(toAdminMember)
      .map((m) =>
        [
          m.id,
          m.name,
          m.email,
          m.segment,
          m.interests.join('; '),
          m.language,
          m.journeyStage,
          m.role,
          m.createdAt,
          m.consentAt,
          m.lastLoginAt,
          m.utmSource,
          m.utmMedium,
          m.utmCampaign,
        ]
          .map(csvCell)
          .join(','),
      );
    return '﻿' + [header.join(','), ...lines].join('\r\n') + '\r\n';
  }

  private where({ q, segment }: MembersFilter): Prisma.MemberWhereInput {
    // PostgreSQL needs explicit case-insensitivity; SQLite LIKE already is (for ASCII) and
    // rejects the `mode` option.
    const insensitive =
      this.config.get('DATABASE_PROVIDER') === 'postgresql' ? { mode: 'insensitive' as const } : {};
    return {
      ...(segment ? { segment } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, ...insensitive } },
              { email: { contains: q.toLowerCase() } },
            ],
          }
        : {}),
    };
  }

  private async find(id: string): Promise<Member> {
    const member = await this.prisma.member.findUnique({ where: { id } });
    if (!member) throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Member not found.');
    return member;
  }

  private async assertNotLastAdmin(): Promise<void> {
    const admins = await this.prisma.member.count({ where: { role: 'admin' } });
    if (admins <= 1) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'LAST_ADMIN',
        'There must always be at least one admin.',
      );
    }
  }
}

/** RFC 4180 quoting, plus a leading apostrophe on values a spreadsheet would run as a formula. */
export function csvCell(value: string | null | undefined): string {
  if (value === null || value === undefined) return '';
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
