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
  participantLimit: z
    .preprocess(emptyToNull, z.coerce.number().int().min(1).max(50).nullable())
    .default(1),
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
    .refine((v) => v === '' || v.startsWith('/') || v.startsWith('https://'), {
      message: 'Use a site path or https URL.',
    })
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

const linkHref = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || v.startsWith('/') || v.startsWith('https://'), {
    message: 'Use a site path (/events) or an https URL.',
  })
  .default('');

/** Official channels shown as cards on the home page. URLs live in the web app's channels config. */
export const SOCIAL_CHANNEL_KEYS = ['whatsapp', 'linkedin', 'instagram', 'x'] as const;
export type SocialChannelKey = (typeof SOCIAL_CHANNEL_KEYS)[number];

export const socialChannelSchema = z.object({
  key: z.enum(SOCIAL_CHANNEL_KEYS),
  visible: z.boolean().default(true),
  /** Free text so admins can write "1.2k" or "300+". */
  count: text(20),
  noteAz: text(140),
  noteEn: text(140),
});
export type SocialChannel = z.output<typeof socialChannelSchema>;

export const socialsSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  channels: z
    .array(socialChannelSchema)
    .max(SOCIAL_CHANNEL_KEYS.length)
    .default(() =>
      SOCIAL_CHANNEL_KEYS.map((key) => ({ key, visible: true, count: '', noteAz: '', noteEn: '' })),
    ),
});
export type SocialsSettings = z.output<typeof socialsSettingsSchema>;

/** People on the /team page, edited in Admin → Site. */
export const teamMemberSchema = z.object({
  name: z.string().trim().min(2).max(80),
  roleAz: text(80),
  roleEn: text(80),
  /** An uploaded image (/api/v1/media/…) or an https URL; empty shows the initials. */
  photo: linkHref,
  linkedin: linkHref,
});
export type TeamMember = z.output<typeof teamMemberSchema>;

const teamDefaults: [string, string, string][] = [
  ['Daryanur Huseynov', 'Təsisçi', 'Founder'],
  ['Nihad Taghiyev', 'Layihə meneceri', 'Project Manager'],
  ['Rasul Mamishov', 'Proqram mühəndisi', 'Software Engineer'],
  ['Aykhan Karimli', 'DevOps mühəndisi', 'DevOps Engineer'],
  ['Fateh Umarov', 'Proqram mühəndisi', 'Software Engineer'],
  ['Turan Huseynli', 'Layihə meneceri', 'Project Manager'],
  ['Vugar Gurbanli', 'Biznesin inkişafı', 'Business Development'],
  ['Narmin Guliyeva', 'Tədqiqatçı', 'Researcher'],
];

export const teamSettingsSchema = z.object({
  members: z
    .array(teamMemberSchema)
    .max(16)
    .default(() =>
      teamDefaults.map(([name, roleAz, roleEn]) => ({
        name,
        roleAz,
        roleEn,
        photo: '',
        linkedin: '',
      })),
    ),
});
export type TeamSettings = z.output<typeof teamSettingsSchema>;

export const SETTING_SCHEMAS = {
  mentorship: mentorshipSettingsSchema,
  announcement: announcementSettingsSchema,
  seasonal: seasonalSettingsSchema,
  socials: socialsSettingsSchema,
  team: teamSettingsSchema,
} as const;
export type SettingKey = keyof typeof SETTING_SCHEMAS;
export const SETTING_KEYS = Object.keys(SETTING_SCHEMAS) as SettingKey[];

export interface SiteSettings {
  mentorship: MentorshipSettings;
  announcement: AnnouncementSettings;
  seasonal: SeasonalSettings;
  socials: SocialsSettings;
  team: TeamSettings;
}

// ─── Event categories ───────────────────────────────────────────────────────────────────────

export const eventCategoryInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(20)
    .regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/),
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

export const adminProgramListQuerySchema = z.object({
  mentor: z.string().trim().max(30).optional(),
  page,
});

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

// ─── Spotlight (big posters at the top of the home page) and uploaded media ────────────────

export const MEDIA_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
] as const;
export type MediaMimeType = (typeof MEDIA_MIME_TYPES)[number];
/** Below Vercel's 4.5 MB request limit, with room for headers. */
export const MAX_MEDIA_BYTES = 3_500_000;

export interface MediaAsset {
  id: string;
  mime: MediaMimeType;
  size: number;
  /** Same-origin path the browser can load, e.g. /api/v1/media/<id>. */
  url: string;
}

export const SPOTLIGHT_TONES = ['blue', 'violet', 'amber', 'rose', 'emerald'] as const;
export type SpotlightTone = (typeof SPOTLIGHT_TONES)[number];

const optionalDate = z.preprocess(emptyToNull, z.coerce.date().nullable()).default(null);

/** Extra images per spotlight item, besides the main one. */
export const MAX_SPOTLIGHT_EXTRA_IMAGES = 11;

export const spotlightInputSchema = z
  .object({
    kickerAz: text(40),
    kickerEn: text(40),
    titleAz: z.string().trim().min(2).max(120),
    titleEn: z.string().trim().min(2).max(120),
    bodyAz: text(300),
    bodyEn: text(300),
    ctaAz: text(40),
    ctaEn: text(40),
    href: linkHref,
    mediaId: z.preprocess(emptyToNull, z.string().uuid().nullable()).default(null),
    /** More uploaded images that turn with the main one in the home carousel. */
    extraMediaIds: z.array(z.string().uuid()).max(MAX_SPOTLIGHT_EXTRA_IMAGES).default([]),
    /** Used when no file is uploaded. */
    imageUrl: linkHref,
    tone: z.enum(SPOTLIGHT_TONES).default('blue'),
    startsAt: optionalDate,
    endsAt: optionalDate,
    active: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  })
  .refine((v) => !v.startsAt || !v.endsAt || v.endsAt > v.startsAt, {
    path: ['endsAt'],
    message: 'End must be after start.',
  });
export const spotlightUpdateSchema = spotlightInputSchema;
export type SpotlightInput = z.input<typeof spotlightInputSchema>;

export interface SpotlightItem {
  id: string;
  kicker: { az: string; en: string };
  title: { az: string; en: string };
  body: { az: string; en: string };
  cta: { az: string; en: string };
  href: string;
  /** Resolved poster: the uploaded file's URL, else imageUrl, else null (tone gradient). */
  image: string | null;
  /** Every image to show in the carousel: the main one first, then the extra uploads. */
  images: string[];
  tone: SpotlightTone;
  /** When the poster leaves the site (ISO), e.g. the application deadline; null = no end date. */
  endsAt: string | null;
}

export interface AdminSpotlightItem extends SpotlightItem {
  mediaId: string | null;
  extraMediaIds: string[];
  imageUrl: string;
  startsAt: string | null;
  active: boolean;
  sortOrder: number;
  /** active && inside its dates right now. */
  live: boolean;
}
