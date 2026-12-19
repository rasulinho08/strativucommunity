import { Injectable, Logger } from '@nestjs/common';
import {
  POINT_RULES,
  levelFor,
  type LeaderboardEntry,
  type PointAction,
  type PointsEntry,
} from '@strativu/shared';
import { Prisma } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Points for taking part. Each (member, action, ref) pays once, so retries and repeated clicks
 * can't farm points. Member.points caches the total for fast leaderboards.
 */
@Injectable()
export class PointsService {
  private readonly logger = new Logger(PointsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Award points; returns false when this was already awarded. Never throws. */
  async award(memberId: string, action: PointAction, refId = ''): Promise<boolean> {
    const points = POINT_RULES[action];
    try {
      await this.prisma.$transaction([
        this.prisma.pointsEntry.create({ data: { memberId, action, points, refId } }),
        this.prisma.member.update({
          where: { id: memberId },
          data: { points: { increment: points } },
        }),
      ]);
      return true;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return false;
      }
      this.logger.warn(`Could not award ${action} to ${memberId}: ${String(error)}`);
      return false;
    }
  }

  async history(memberId: string, take = 15): Promise<PointsEntry[]> {
    const rows = await this.prisma.pointsEntry.findMany({
      where: { memberId },
      orderBy: { createdAt: 'desc' },
      take,
    });
    return rows.map((row) => ({
      action: row.action as PointAction,
      points: row.points,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  /** Top members (public or members-only profiles; private ones are left out). */
  async leaderboard(
    period: 'all' | '30d',
    signedIn: boolean,
    take = 50,
  ): Promise<LeaderboardEntry[]> {
    const visibility = signedIn
      ? { in: ['public', 'members'] as ('public' | 'members')[] }
      : ('public' as const);
    let ranked: { memberId: string; points: number }[];
    if (period === 'all') {
      const members = await this.prisma.member.findMany({
        where: { visibility, points: { gt: 0 }, handle: { not: null } },
        orderBy: [{ points: 'desc' }, { createdAt: 'asc' }],
        take,
        select: { id: true, points: true },
      });
      ranked = members.map((m) => ({ memberId: m.id, points: m.points }));
    } else {
      const groups = await this.prisma.pointsEntry.groupBy({
        by: ['memberId'],
        where: {
          createdAt: { gte: new Date(Date.now() - 30 * DAY_MS) },
          member: { visibility, handle: { not: null } },
        },
        _sum: { points: true },
        orderBy: { _sum: { points: 'desc' } },
        take,
      });
      ranked = groups.map((g) => ({ memberId: g.memberId, points: g._sum.points ?? 0 }));
    }
    const members = await this.prisma.member.findMany({
      where: { id: { in: ranked.map((r) => r.memberId) } },
      select: { id: true, handle: true, name: true, headline: true, points: true },
    });
    const byId = new Map(members.map((m) => [m.id, m]));
    return ranked.flatMap((entry, index) => {
      const member = byId.get(entry.memberId);
      if (!member?.handle) return [];
      return [
        {
          rank: index + 1,
          handle: member.handle,
          name: member.name,
          headline: member.headline,
          points: entry.points,
          level: levelFor(member.points).level,
        },
      ];
    });
  }
}
