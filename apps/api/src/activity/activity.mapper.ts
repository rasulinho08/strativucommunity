import {
  ONLINE_WINDOW_MINUTES,
  type ActiveSessionItem,
  type AuditAction,
  type AuditLogItem,
  type AuthEventItem,
  type DeviceType,
} from '@strativu/shared';
import type { AdminAuditLog, AuthEvent, Member, Session } from '#/generated/prisma/client.js';
import { parseUserAgent } from '#/common/user-agent.js';

const asDevice = (value: string): DeviceType =>
  (['desktop', 'mobile', 'tablet', 'bot', 'unknown'] as const).includes(value as DeviceType)
    ? (value as DeviceType)
    : 'unknown';

export function toAuthEventItem(
  row: AuthEvent & { member: Pick<Member, 'name'> | null },
): AuthEventItem {
  return {
    id: row.id,
    type: row.type,
    createdAt: row.createdAt.toISOString(),
    memberId: row.memberId,
    memberName: row.member?.name ?? null,
    email: row.email,
    ipMasked: row.ipMasked,
    country: row.country,
    device: asDevice(row.device),
    browser: row.browser,
    os: row.os,
  };
}

export function isOnline(lastUsedAt: Date, now = Date.now()): boolean {
  return now - lastUsedAt.getTime() <= ONLINE_WINDOW_MINUTES * 60_000;
}

export function toSessionItem(
  row: Session & { member: Pick<Member, 'name' | 'email'> },
  now = Date.now(),
): ActiveSessionItem {
  return {
    id: row.id,
    memberId: row.memberId,
    memberName: row.member.name,
    memberEmail: row.member.email,
    createdAt: row.createdAt.toISOString(),
    lastUsedAt: row.lastUsedAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    ipMasked: row.ipMasked,
    country: row.country,
    online: isOnline(row.lastUsedAt, now),
    ...parseUserAgent(row.userAgent ?? undefined),
  };
}

export function toAuditItem(
  row: AdminAuditLog & { actor: Pick<Member, 'name'> | null },
): AuditLogItem {
  return {
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    actorId: row.actorId,
    actorName: row.actor?.name ?? null,
    action: row.action as AuditAction,
    targetType: row.targetType,
    targetId: row.targetId,
    targetLabel: row.targetLabel,
    ipMasked: row.ipMasked,
  };
}
