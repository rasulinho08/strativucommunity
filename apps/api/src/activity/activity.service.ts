import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import {
  ADMIN_PAGE_SIZE,
  ONLINE_WINDOW_MINUTES,
  type ActiveSessionList,
  type AuditAction,
  type AuditLogList,
  type AuthEventList,
  type AuthEventType,
  type MemberActivity,
  type adminAuditQuerySchema,
  type adminEventsQuerySchema,
  type adminSessionsQuerySchema,
} from '@strativu/shared';
import type { z } from 'zod';
import { ApiException } from '#/common/api.exception.js';
import type { ClientContext } from '#/common/client-context.js';
import type { Member, Prisma } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';
import { toAuditItem, toAuthEventItem, toSessionItem } from './activity.mapper.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function paged<T>(items: T[], total: number, page: number) {
  return {
    items,
    page,
    pageSize: ADMIN_PAGE_SIZE,
    total,
    totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
  };
}

export interface AuditTarget {
  type?: string;
  id?: string;
  label?: string;
}

/**
 * Account security log (who signed up, logged in, failed to log in, logged out …) and the
 * admin audit trail. Writing never breaks the request it describes: failures are only logged.
 */
@Injectable()
export class ActivityService {
  private readonly logger = new Logger(ActivityService.name);

  constructor(private readonly prisma: PrismaService) {}

  async recordAuth(
    type: AuthEventType,
    client: ClientContext | undefined,
    who: { memberId?: string | null; email?: string | null } = {},
  ): Promise<void> {
    try {
      await this.prisma.authEvent.create({
        data: {
          type,
          memberId: who.memberId ?? null,
          email: who.email?.toLowerCase().slice(0, 254) ?? null,
          ipMasked: client?.ipMasked ?? null,
          country: client?.country ?? null,
          device: client?.device ?? 'unknown',
          browser: client?.browser ?? null,
          os: client?.os ?? null,
        },
      });
    } catch (error) {
      this.logger.warn(`Could not record auth event ${type}: ${String(error)}`);
    }
  }

  async audit(
    actor: Pick<Member, 'id'>,
    action: AuditAction,
    client: ClientContext | undefined,
    target: AuditTarget = {},
  ): Promise<void> {
    try {
      await this.prisma.adminAuditLog.create({
        data: {
          actorId: actor.id,
          action,
          targetType: target.type ?? null,
          targetId: target.id?.slice(0, 64) ?? null,
          targetLabel: target.label?.slice(0, 254) ?? null,
          ipMasked: client?.ipMasked ?? null,
        },
      });
    } catch (error) {
      this.logger.warn(`Could not record audit ${action}: ${String(error)}`);
    }
  }

  // --- admin reads ------------------------------------------------------------------------

  async events(query: z.output<typeof adminEventsQuerySchema>): Promise<AuthEventList> {
    const where: Prisma.AuthEventWhereInput = {
      ...(query.type ? { type: query.type } : {}),
      ...(query.memberId ? { memberId: query.memberId } : {}),
      ...(query.q
        ? {
            OR: [
              { email: { contains: query.q.toLowerCase() } },
              { member: { name: { contains: query.q } } },
              { ipMasked: { startsWith: query.q } },
            ],
          }
        : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.authEvent.count({ where }),
      this.prisma.authEvent.findMany({
        where,
        include: { member: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
      }),
    ]);
    return paged(rows.map(toAuthEventItem), total, query.page);
  }

  async sessions(query: z.output<typeof adminSessionsQuerySchema>): Promise<ActiveSessionList> {
    const now = Date.now();
    const where: Prisma.SessionWhereInput = {
      expiresAt: { gt: new Date(now) },
      ...(query.memberId ? { memberId: query.memberId } : {}),
      ...(query.onlineOnly
        ? { lastUsedAt: { gte: new Date(now - ONLINE_WINDOW_MINUTES * 60_000) } }
        : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.session.count({ where }),
      this.prisma.session.findMany({
        where,
        include: { member: { select: { name: true, email: true } } },
        orderBy: { lastUsedAt: 'desc' },
        skip: (query.page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
      }),
    ]);
    return paged(
      rows.map((row) => toSessionItem(row, now)),
      total,
      query.page,
    );
  }

  async auditLog(query: z.output<typeof adminAuditQuerySchema>): Promise<AuditLogList> {
    const where: Prisma.AdminAuditLogWhereInput = query.action ? { action: query.action } : {};
    const [total, rows] = await Promise.all([
      this.prisma.adminAuditLog.count({ where }),
      this.prisma.adminAuditLog.findMany({
        where,
        include: { actor: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
      }),
    ]);
    return paged(rows.map(toAuditItem), total, query.page);
  }

  async memberActivity(memberId: string): Promise<MemberActivity> {
    const now = Date.now();
    const [sessions, events, failedLoginsLast24h] = await Promise.all([
      this.prisma.session.findMany({
        where: { memberId, expiresAt: { gt: new Date(now) } },
        include: { member: { select: { name: true, email: true } } },
        orderBy: { lastUsedAt: 'desc' },
      }),
      this.prisma.authEvent.findMany({
        where: { memberId },
        include: { member: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      this.prisma.authEvent.count({
        where: {
          type: 'login_failed',
          createdAt: { gte: new Date(now - DAY_MS) },
          memberId,
        },
      }),
    ]);
    return {
      sessions: sessions.map((row) => toSessionItem(row, now)),
      events: events.map(toAuthEventItem),
      failedLoginsLast24h,
    };
  }

  // --- admin writes -----------------------------------------------------------------------

  /** End one session (signs that browser out). */
  async revokeSession(
    actor: Member,
    sessionId: string,
    client: ClientContext | undefined,
  ): Promise<void> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: { member: { select: { email: true } } },
    });
    if (!session) throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Session not found.');
    await this.prisma.session.delete({ where: { id: sessionId } });
    await Promise.all([
      this.recordAuth('session_revoked', client, {
        memberId: session.memberId,
        email: session.member.email,
      }),
      this.audit(actor, 'session.revoke', client, {
        type: 'member',
        id: session.memberId,
        label: session.member.email,
      }),
    ]);
  }

  /** Sign a member out everywhere. */
  async revokeAllSessions(
    actor: Member,
    memberId: string,
    client: ClientContext | undefined,
  ): Promise<{ revoked: number }> {
    const member = await this.prisma.member.findUnique({
      where: { id: memberId },
      select: { email: true },
    });
    if (!member) throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Member not found.');
    const { count } = await this.prisma.session.deleteMany({ where: { memberId } });
    await Promise.all([
      this.recordAuth('session_revoked', client, { memberId, email: member.email }),
      this.audit(actor, 'session.revoke_all', client, {
        type: 'member',
        id: memberId,
        label: member.email,
      }),
    ]);
    return { revoked: count };
  }
}
