import { z } from 'zod';
import type { Paginated } from './admin.js';

/** Security-relevant account events, kept for the admin activity log. */
export const AUTH_EVENT_TYPES = [
  'signup',
  'login_success',
  'login_failed',
  'logout',
  'password_changed',
  'profile_updated',
  'account_deleted',
  'session_revoked',
] as const;
export const authEventTypeSchema = z.enum(AUTH_EVENT_TYPES);
export type AuthEventType = z.infer<typeof authEventTypeSchema>;

export const DEVICE_TYPES = ['desktop', 'mobile', 'tablet', 'bot', 'unknown'] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];

/** Parsed User-Agent, as shown in admin lists. */
export interface ClientSummary {
  device: DeviceType;
  browser: string | null;
  os: string | null;
}

export interface AuthEventItem extends ClientSummary {
  id: string;
  type: AuthEventType;
  createdAt: string;
  memberId: string | null;
  memberName: string | null;
  /** Email that was used (for failed logins it may not belong to any member). */
  email: string | null;
  /** IP with the last part hidden (e.g. 85.132.10.0). */
  ipMasked: string | null;
  country: string | null;
}

/** Query string of GET /admin/activity/events. */
export const adminEventsQuerySchema = z.object({
  type: authEventTypeSchema.optional(),
  memberId: z.uuid().optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type AdminEventsQuery = z.input<typeof adminEventsQuerySchema>;

export interface ActiveSessionItem extends ClientSummary {
  id: string;
  memberId: string;
  memberName: string;
  memberEmail: string;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  ipMasked: string | null;
  country: string | null;
  /** True when the session was used in the last ONLINE_WINDOW_MINUTES minutes. */
  online: boolean;
}

/** A member counts as "online" if their session was used within this many minutes. */
export const ONLINE_WINDOW_MINUTES = 10;

export const adminSessionsQuerySchema = z.object({
  memberId: z.uuid().optional(),
  onlineOnly: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type AdminSessionsQuery = z.input<typeof adminSessionsQuerySchema>;

/** Things admins do, recorded in the audit log. */
export const AUDIT_ACTIONS = [
  'member.update',
  'member.delete',
  'session.revoke',
  'session.revoke_all',
  'blog.create',
  'blog.update',
  'blog.delete',
  'blog.import_medium',
  'blog.import_link',
  'newsletter.campaign_create',
  'newsletter.campaign_update',
  'newsletter.campaign_delete',
  'newsletter.campaign_send',
  'newsletter.campaign_test',
  'newsletter.subscriber_delete',
  'members.export',
  'newsletter.export',
  'mentor.create',
  'mentor.decide',
  'event.create',
  'event.update',
  'event.delete',
  'event.export',
  'blog.review',
  'mentor.update',
  'settings.update',
  'event_category.create',
  'event_category.update',
  'event_category.delete',
  'spotlight.create',
  'spotlight.update',
  'spotlight.delete',
  'media.upload',
  'mentorship.import',
  'mentorship.application_update',
  'mentorship.application_delete',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export interface AuditLogItem {
  id: string;
  createdAt: string;
  actorId: string | null;
  actorName: string | null;
  action: AuditAction;
  targetType: string | null;
  targetId: string | null;
  /** Short human-readable description of the target (e.g. a member's email). */
  targetLabel: string | null;
  ipMasked: string | null;
}

export const adminAuditQuerySchema = z.object({
  action: z.enum(AUDIT_ACTIONS).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type AdminAuditQuery = z.input<typeof adminAuditQuerySchema>;

export type AuthEventList = Paginated<AuthEventItem>;
export type ActiveSessionList = Paginated<ActiveSessionItem>;
export type AuditLogList = Paginated<AuditLogItem>;

/** Everything about one member's activity, for their admin page. */
export interface MemberActivity {
  sessions: ActiveSessionItem[];
  events: AuthEventItem[];
  failedLoginsLast24h: number;
}
