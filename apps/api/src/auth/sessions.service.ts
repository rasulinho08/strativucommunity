import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { AppConfigService } from '#/config/app-config.service.js';
import type { Member } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Don't write lastUsedAt on every request. */
const TOUCH_INTERVAL_MS = 60 * 60 * 1000;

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

  async create(memberId: string, userAgent?: string): Promise<{ token: string; expiresAt: Date }> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + this.ttlMs);
    await this.prisma.session.create({
      data: {
        tokenHash: hashToken(token),
        memberId,
        expiresAt,
        userAgent: userAgent?.slice(0, 300) ?? null,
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

  async revoke(token: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }

  /** Sign a member out everywhere, optionally keeping the current session. */
  async revokeAll(memberId: string, exceptTokenHash?: string): Promise<void> {
    await this.prisma.session.deleteMany({
      where: { memberId, ...(exceptTokenHash ? { tokenHash: { not: exceptTokenHash } } : {}) },
    });
  }
}
