import { z } from 'zod';
import { userRoleSchema, type SessionUser } from './auth.js';
import {
  journeyStageSchema,
  memberSegmentSchema,
  type JourneyStage,
  type MemberSegment,
} from './enums.js';

export const ADMIN_PAGE_SIZE = 25;

/** Query string of GET /admin/members. */
export const adminMembersQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  segment: memberSegmentSchema.optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type AdminMembersQuery = z.input<typeof adminMembersQuerySchema>;

/** What an admin may change on a member. */
export const adminUpdateMemberSchema = z
  .object({
    journeyStage: journeyStageSchema.optional(),
    role: userRoleSchema.optional(),
  })
  .refine((value) => value.journeyStage !== undefined || value.role !== undefined, {
    message: 'Nothing to update.',
  });
export type AdminUpdateMemberInput = z.input<typeof adminUpdateMemberSchema>;

/** Full member record for admins (includes consent and attribution data). */
export interface AdminMember extends SessionUser {
  consentAt: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  lastLoginAt: string | null;
  hasPassword: boolean;
  updatedAt: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AdminStats {
  totalMembers: number;
  newLast7Days: number;
  newLast30Days: number;
  bySegment: Record<MemberSegment, number>;
  byJourneyStage: Record<JourneyStage, number>;
}
