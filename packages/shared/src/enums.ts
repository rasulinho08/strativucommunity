import { z } from 'zod';

export const MEMBER_SEGMENTS = [
  'student',
  'developer',
  'cybersecurity',
  'product_builder',
  'founder',
  'mentor',
  'expert',
] as const;
export const memberSegmentSchema = z.enum(MEMBER_SEGMENTS);
export type MemberSegment = z.infer<typeof memberSegmentSchema>;

export const LANGUAGES = ['az', 'en'] as const;
export const languageSchema = z.enum(LANGUAGES);
export type Language = z.infer<typeof languageSchema>;
export const DEFAULT_LANGUAGE: Language = 'az';

/** Where a person is on the community journey. Registration makes someone a `member`. */
export const JOURNEY_STAGES = [
  'follower',
  'member',
  'active',
  'contributor',
  'project_team',
] as const;
export const journeyStageSchema = z.enum(JOURNEY_STAGES);
export type JourneyStage = z.infer<typeof journeyStageSchema>;
