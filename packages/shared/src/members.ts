import { z } from 'zod';
import {
  journeyStageSchema,
  languageSchema,
  memberSegmentSchema,
  type JourneyStage,
  type Language,
  type MemberSegment,
} from './enums.js';

/**
 * Suggested interest keys shown in the join form. Labels live in the web app's i18n files.
 * The API accepts any short string so this list can evolve without a breaking change.
 */
export const INTEREST_OPTIONS = [
  'ai',
  'cybersecurity',
  'software_engineering',
  'product',
  'startups',
  'data',
  'design',
  'career',
] as const;
export type InterestOption = (typeof INTEREST_OPTIONS)[number];

export const MEMBER_LIMITS = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 254,
  interestsMax: 10,
  interestMax: 50,
  utmMax: 200,
} as const;

const optionalUtm = z.string().trim().min(1).max(MEMBER_LIMITS.utmMax).optional();

export const createMemberSchema = z.object({
  name: z.string().trim().min(MEMBER_LIMITS.nameMin).max(MEMBER_LIMITS.nameMax),
  email: z.string().trim().toLowerCase().max(MEMBER_LIMITS.emailMax).pipe(z.email()),
  segment: memberSegmentSchema,
  interests: z
    .array(z.string().trim().min(1).max(MEMBER_LIMITS.interestMax))
    .max(MEMBER_LIMITS.interestsMax),
  language: languageSchema,
  consent: z.literal(true),
  utmSource: optionalUtm,
  utmMedium: optionalUtm,
  utmCampaign: optionalUtm,
});

/** What the client sends (before trimming/lowercasing). */
export type CreateMemberInput = z.input<typeof createMemberSchema>;
/** What the server works with after validation. */
export type CreateMemberDto = z.output<typeof createMemberSchema>;

/** Public representation of a member returned by the API (no internal fields). */
export interface MemberResponse {
  id: string;
  name: string;
  email: string;
  segment: MemberSegment;
  interests: string[];
  language: Language;
  journeyStage: JourneyStage;
  createdAt: string;
}

export const memberResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.email(),
  segment: memberSegmentSchema,
  interests: z.array(z.string()),
  language: languageSchema,
  journeyStage: journeyStageSchema,
  createdAt: z.iso.datetime(),
}) satisfies z.ZodType<MemberResponse>;
