import { z } from 'zod';
import type { Paginated } from './admin.js';
import type { MentorCard, ProfileLinks } from './community.js';

const emptyToNull = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? null : value;
const text = (max: number) => z.string().trim().max(max).default('');
const page = z.coerce.number().int().min(1).max(10_000).default(1);

// ─── Site settings (admin-editable, one JSON value per key) ─────────────────────────────────

export const MENTORSHIP_PROGRAM_STATUSES = ['open', 'paused', 'closed'] as const;
export const SEASONAL_THEMES = ['none', 'new_year'] as const;

export const mentorshipSettingsSchema = z.object({
  /** open: booking shown; paused: page visible, booking hidden; closed: page says the programme is closed. */
  status: z.enum(MENTORSHIP_PROGRAM_STATUSES).default('open'),
  pricing: z.enum(['free', 'paid']).default('free'),
  pilot: z.boolean().default(true),
  sessionMinutes: z.coerce.number().int().min(15).max(180).default(30),
  frequencyAz: text(120),
  frequencyEn: text(120),
  /** Max sessions one participant may book per month; null = no limit. */
  participantLimit: z.preprocess(emptyToNull, z.coerce.number().int().min(1).max(50).nullable()).default(1),
  cancellationHours: z.coerce.number().int().min(0).max(168).default(24),
  priceNoteAz: text(200),
  priceNoteEn: text(200),
  introAz: text(600),
  introEn: text(600),
  feedbackEnabled: z.boolean().default(true),
});
export type MentorshipSettings = z.output<typeof mentorshipSettingsSchema>;

export const announcementSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  textAz: text(160),
  textEn: text(160),
  /** Site path ("/mentorship") or https URL. */
  href: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || v.startsWith('/') || v.startsWith('https://'), { message: 'Use a site path or https URL.' })
    .default(''),
  linkLabelAz: text(40),
  linkLabelEn: text(40),
});
export type AnnouncementSettings = z.output<typeof announcementSettingsSchema>;

export const seasonalSettingsSchema = z.object({
  theme: z.enum(SEASONAL_THEMES).default('none'),
  /** Falling snow on top of the theme decorations. */
  snow: z.boolean().default(true),
});
export type SeasonalSettings = z.output<typeof seasonalSettingsSchema>;

const mediaUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || v.startsWith('/') || v.startsWith('https://'), {
    message: 'Use a site path (/videos/…) or an https URL.',
  })
  .default('');

/** One scene of the home page scroll story (Knowledge → Connection → Trust → Ecosystem). */
export const storySceneSchema = z.object({
  /** MP4/WebM, muted loop. Empty = the scene's drawn animation. */
  videoUrl: mediaUrl,
  /** Still shown while the video loads and for visitors who turn animations off. */
  posterUrl: mediaUrl,
});
export type StoryScene = z.output<typeof storySceneSchema>;

export const STORY_SCENE_KEYS = ['knowledge', 'connection', 'trust', 'ecosystem'] as const;

export const storySettingsSchema = z.object({
  enabled: z.boolean().default(true),
  scenes: z
    .array(storySceneSchema)
    .length(4)
    .default(() => STORY_SCENE_KEYS.map(() => ({ videoUrl: '', posterUrl: '' }))),
});
export type StorySettings = z.output<typeof storySettingsSchema>;

export const SETTING_SCHEMAS = {
  mentorship: mentorshipSettingsSchema,
  announcement: announcementSettingsSchema,
  seasonal: seasonalSettingsSchema,
  story: storySettingsSchema,
} as const;
export type SettingKey = keyof typeof SETTING_SCHEMAS;
export const SETTING_KEYS = Object.keys(SETTING_SCHEMAS) as SettingKey[];

export interface SiteSettings {
  mentorship: MentorshipSettings;
  announcement: AnnouncementSettings;
  seasonal: SeasonalSettings;
  story: StorySettings;
}

// ─── Event categories ───────────────────────────────────────────────────────────────────────

export const eventCategoryInputSchema = z.object({
  slug: z.string().trim().min(2).max(20).regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/),
  nameAz: z.string().trim().min(2).max(60),
  nameEn: z.string().trim().min(2).max(60),
  description: text(300),
  active: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
});
export type EventCategoryInput = z.input<typeof eventCategoryInputSchema>;
export const eventCategoryUpdateSchema = eventCategoryInputSchema.omit({ slug: true }).partial();
export type EventCategoryUpdate = z.input<typeof eventCategoryUpdateSchema>;

export interface EventCategory {
  id: string;
  slug: string;
  nameAz: string;
  nameEn: string;
  description: string;
  active: boolean;
  sortOrder: number;
  /** How many events use it (admin list only). */
  events?: number;
}

// ─── Mentorship programme ───────────────────────────────────────────────────────────────────

/** Sent by the page when the Calendly embed reports "event scheduled". */
export const bookingInputSchema = z.object({
  mentorHandle: z.string().trim().min(2).max(30),
  topic: text(500),
  eventUri: z.preprocess(emptyToNull, z.url().max(300).nullable()).default(null),
  inviteeUri: z.preprocess(emptyToNull, z.url().max(300).nullable()).default(null),
  /** utm_source or the social network the visitor came from. */
  source: text(40),
});
export type BookingInput = z.input<typeof bookingInputSchema>;

export const sessionFeedbackSchema = z.object({
  mentorHandle: z.string().trim().min(2).max(30),
  name: text(100),
  email: z.preprocess(emptyToNull, z.email().max(254).nullable()).default(null),
  rating: z.coerce.number().int().min(1).max(5),
  recommend: z.boolean().nullable().default(null),
  comment: text(2000),
});
export type SessionFeedbackInput = z.input<typeof sessionFeedbackSchema>;

export interface ProgramOverview {
  settings: MentorshipSettings;
  mentors: MentorCard[];
  stats: { mentors: number; bookings: number; rating: number | null; reviews: number };
}

/** Public mentor page in the programme (approved mentors only). */
export interface MentorPage extends MentorCard {
  memberBio: string;
  links: ProfileLinks;
}

export interface MentorBookingItem {
  id: string;
  createdAt: string;
  mentor: { name: string; handle: string };
  member: { id: string; name: string; email: string } | null;
  topic: string;
  source: string;
  eventUri: string | null;
}

export interface SessionFeedbackItem {
  id: string;
  createdAt: string;
  mentor: { name: string; handle: string };
  name: string;
  email: string;
  memberId: string | null;
  rating: number;
  recommend: boolean | null;
  comment: string;
}

export const adminProgramListQuerySchema = z.object({ mentor: z.string().trim().max(30).optional(), page });

export interface AdminProgramOverview {
  bookings30d: number;
  bookingsTotal: number;
  feedbackTotal: number;
  averageRating: number | null;
  recommendRate: number | null;
  bySource: { label: string; count: number }[];
  byMentor: { name: string; handle: string; bookings: number; rating: number | null }[];
}

export type MentorBookingList = Paginated<MentorBookingItem>;
export type SessionFeedbackList = Paginated<SessionFeedbackItem>;
