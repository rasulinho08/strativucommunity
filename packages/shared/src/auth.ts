import { z } from 'zod';
import {
  languageSchema,
  memberSegmentSchema,
  type JourneyStage,
  type Language,
  type MemberSegment,
} from './enums.js';
import { createMemberSchema, MEMBER_LIMITS } from './members.js';

export const USER_ROLES = ['member', 'admin'] as const;
export const userRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof userRoleSchema>;

/**
 * NIST SP 800-63B style: length matters, no composition rules. 128 max keeps hashing cheap
 * and stops absurd payloads.
 */
export const PASSWORD_LIMITS = { min: 8, max: 128 } as const;
export const passwordSchema = z.string().min(PASSWORD_LIMITS.min).max(PASSWORD_LIMITS.max);

const emailSchema = z.string().trim().toLowerCase().max(MEMBER_LIMITS.emailMax).pipe(z.email());

/** Sign up = become a member and create login credentials in one step. */
export const signupSchema = createMemberSchema.extend({ password: passwordSchema });
export type SignupInput = z.input<typeof signupSchema>;
export type SignupDto = z.output<typeof signupSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  // No length rules on login: never reveal the policy for existing passwords.
  password: z.string().min(1).max(PASSWORD_LIMITS.max),
});
export type LoginInput = z.input<typeof loginSchema>;
export type LoginDto = z.output<typeof loginSchema>;

/** Fields a member can edit on their own profile. */
export const updateProfileSchema = z.object({
  name: z.string().trim().min(MEMBER_LIMITS.nameMin).max(MEMBER_LIMITS.nameMax),
  segment: memberSegmentSchema,
  interests: z
    .array(z.string().trim().min(1).max(MEMBER_LIMITS.interestMax))
    .max(MEMBER_LIMITS.interestsMax),
  language: languageSchema,
});
export type UpdateProfileInput = z.input<typeof updateProfileSchema>;
export type UpdateProfileDto = z.output<typeof updateProfileSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(PASSWORD_LIMITS.max),
  newPassword: passwordSchema,
});
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;

export const deleteAccountSchema = z.object({
  password: z.string().min(1).max(PASSWORD_LIMITS.max),
});
export type DeleteAccountInput = z.input<typeof deleteAccountSchema>;

/** The signed-in person, as returned by GET /auth/me and the account endpoints. */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  segment: MemberSegment;
  interests: string[];
  language: Language;
  journeyStage: JourneyStage;
  role: UserRole;
  createdAt: string;
}

export const SESSION_COOKIE = 'strativu_session';
