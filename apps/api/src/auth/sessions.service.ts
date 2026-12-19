import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { ClientContext } from '#/common/client-context.js';
import { AppConfigService } from '#/config/app-config.service.js';
import type { Member } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
/**
 * Don't write lastUsedAt on every request, but often enough that "online now" in the admin
 * panel (ONLINE_WINDOW_MINUTES) is accurate.
 */
const TOUCH_INTERVAL_MS = 2 * 60 * 1000;

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Server-side sessions. The browser cookie holds a 256-bit random token; the database only
 * stores its SHA-256 hash, so a database leak does not expose usable sessions.
 */
@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
  ) {}

  get ttlMs(): number {
    return this.config.get('SESSION_TTL_DAYS') * DAY_MS;
  }

  async create(
    memberId: string,
    client?: Pick<ClientContext, 'userAgent' | 'ipMasked' | 'country'>,
  ): Promise<{ token: string; expiresAt: Date }> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + this.ttlMs);
    await this.prisma.session.create({
      data: {
        tokenHash: hashToken(token),
        memberId,
        expiresAt,
        userAgent: client?.userAgent?.slice(0, 300) ?? null,
        ipMasked: client?.ipMasked ?? null,
        country: client?.country ?? null,
      },
    });
    // Opportunistic cleanup of this member's expired sessions.
    await this.prisma.session.deleteMany({ where: { memberId, expiresAt: { lt: new Date() } } });
    return { token, expiresAt };
  }

  /** The member behind a session token, or null if the token is unknown or expired. */
  async validate(token: string): Promise<{ member: Member; tokenHash: string } | null> {
    const tokenHash = hashToken(token);
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: { member: true },
    });
    if (!session) return null;

    const now = Date.now();
    if (session.expiresAt.getTime() <= now) {
      await this.prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
      return null;
    }
    if (now - session.lastUsedAt.getTime() > TOUCH_INTERVAL_MS) {
      await this.prisma.session
        .update({ where: { id: session.id }, data: { lastUsedAt: new Date(now) } })
        .catch(() => undefined);
    }
    return { member: session.member, tokenHash };
  }

  /** Sign this browser out. Returns whose session it was (for the activity log). */
  async revoke(token: string): Promise<{ memberId: string; email: string } | null> {
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { member: { select: { email: true } } },
    });
    if (!session) return null;
    await this.prisma.session.deleteMany({ where: { id: session.id } });
    return { memberId: session.memberId, email: session.member.email };
  }

  /** Sign a member out everywhere, optionally keeping the current session. */
  async revokeAll(memberId: string, exceptTokenHash?: string): Promise<void> {
    await this.prisma.session.deleteMany({
      where: { memberId, ...(exceptTokenHash ? { tokenHash: { not: exceptTokenHash } } : {}) },
    });
  }
}
