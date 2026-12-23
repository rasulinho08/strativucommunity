import { z } from 'zod';
import type { Paginated } from './admin.js';
import { languageSchema, memberSegmentSchema, type Language, type MemberSegment } from './enums.js';

const emptyToNull = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? null : value;
const httpsUrl = z
  .url()
  .max(300)
  .refine((value) => value.startsWith('https://'), { message: 'Must start with https://' });
const optionalUrl = z.preprocess(emptyToNull, httpsUrl.nullable());
const page = z.coerce.number().int().min(1).max(10_000).default(1);
const tag = z.string().trim().min(1).max(40);

// ─── Public member profiles ────────────────────────────────────────────────────────────────

/** Who can see a member's profile page. */
export const PROFILE_VISIBILITIES = ['public', 'members', 'private'] as const;
export const profileVisibilitySchema = z.enum(PROFILE_VISIBILITIES);
export type ProfileVisibility = z.infer<typeof profileVisibilitySchema>;

/** URL handle: lowercase letters, digits, hyphen or underscore, 3–30 characters. */
export const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(30)
  .regex(/^[a-z0-9](?:[a-z0-9_-]*[a-z0-9])?$/);

export const profileLinksSchema = z.object({
  linkedin: optionalUrl.default(null),
  github: optionalUrl.default(null),
  website: optionalUrl.default(null),
  x: optionalUrl.default(null),
});
export type ProfileLinks = z.infer<typeof profileLinksSchema>;

/** Body of PATCH /account/profile (the public part of the profile). */
export const updatePublicProfileSchema = z.object({
  handle: handleSchema,
  headline: z.string().trim().max(120).default(''),
  bio: z.string().trim().max(1500).default(''),
  location: z.string().trim().max(80).default(''),
  skills: z.array(tag).max(15).default([]),
  links: profileLinksSchema.default({ linkedin: null, github: null, website: null, x: null }),
  visibility: profileVisibilitySchema.default('members'),
});
export type UpdatePublicProfileInput = z.input<typeof updatePublicProfileSchema>;

export interface MemberCard {
  id: string;
  handle: string;
  name: string;
  headline: string;
  segment: MemberSegment;
  location: string;
  skills: string[];
  points: number;
  level: number;
  isMentor: boolean;
  joinedAt: string;
}

export interface MemberProfile extends MemberCard {
  bio: string;
  links: ProfileLinks;
  visibility: ProfileVisibility;
  badges: BadgeKey[];
  stats: {
    eventsAttended: number;
    postsPublished: number;
    mentoringSessions: number;
    feedbackGiven: number;
  };
  mentor: MentorProfile | null;
  /** Upcoming and recent events they registered for (only shown to themselves and admins). */
  recentPosts: { slug: string; title: string; publishedAt: string | null }[];
}

/** The signed-in member's own editable public profile. */
export interface OwnPublicProfile {
  handle: string;
  headline: string;
  bio: string;
  location: string;
  skills: string[];
  links: ProfileLinks;
  visibility: ProfileVisibility;
  /** 0–100: how complete the profile is (drives the "complete your profile" nudge). */
  completeness: number;
}

export const membersQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  segment: memberSegmentSchema.optional(),
  mentors: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  page,
});
export type MembersQuery = z.input<typeof membersQuerySchema>;
export const MEMBERS_PAGE_SIZE = 24;

// ─── Mentors ───────────────────────────────────────────────────────────────────────────────

export const MENTOR_STATUSES = ['pending', 'approved', 'rejected', 'paused'] as const;
export const mentorStatusSchema = z.enum(MENTOR_STATUSES);
export type MentorStatus = z.infer<typeof mentorStatusSchema>;

export const SESSION_FORMATS = ['online', 'offline'] as const;

/** Body of POST /mentors/apply and PATCH /mentors/me. */
export const mentorOfferingSchema = z.object({
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).default(''),
  minutes: z.coerce.number().int().min(15).max(120).default(30),
});
export type MentorOffering = z.output<typeof mentorOfferingSchema>;

export const mentorApplicationSchema = z.object({
  expertise: z.array(tag).min(1).max(10),
  topics: z.string().trim().min(20).max(1000),
  company: z.string().trim().max(100).default(''),
  role: z.string().trim().max(100).default(''),
  yearsExperience: z.coerce.number().int().min(0).max(60),
  formats: z.array(z.enum(SESSION_FORMATS)).min(1).default(['online']),
  availability: z.string().trim().max(200).default(''),
  /** Requests a mentor accepts per month; 0 = not taking requests right now. */
  monthlyCapacity: z.coerce.number().int().min(0).max(30).default(2),
  languages: z.array(languageSchema).min(1).default(['az']),
  /** Public Calendly link the mentor's page embeds for booking. */
  calendlyUrl: z
    .preprocess(
      emptyToNull,
      httpsUrl
        .refine((url) => /^https:\/\/(www\.)?calendly\.com\//.test(url), {
          message: 'Must be a calendly.com link.',
        })
        .nullable(),
    )
    .default(null),
  bio: z.string().trim().max(5000).default(''),
  achievements: z.array(z.string().trim().min(1).max(160)).max(10).default([]),
  offerings: z.array(mentorOfferingSchema).max(6).default([]),
  sessionMinutes: z.coerce.number().int().min(15).max(120).default(30),
});
export type MentorApplicationInput = z.input<typeof mentorApplicationSchema>;

export interface MentorProfile {
  memberId: string;
  status: MentorStatus;
  expertise: string[];
  topics: string;
  company: string;
  role: string;
  yearsExperience: number;
  formats: ('online' | 'offline')[];
  availability: string;
  monthlyCapacity: number;
  languages: Language[];
  /** Completed sessions and average rating from mentees' feedback. */
  sessionsCompleted: number;
  rating: number | null;
  reviews: number;
  acceptingRequests: boolean;
  calendlyUrl: string | null;
  bio: string;
  achievements: string[];
  offerings: MentorOffering[];
  sessionMinutes: number;
  featured: boolean;
  sortOrder: number;
  /** Sessions booked through Calendly and the average post-session rating. */
  bookings: number;
  sessionRating: number | null;
  sessionReviews: number;
}

export interface MentorCard extends MemberCard {
  mentor: MentorProfile;
}

export const mentorsQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  expertise: tag.optional(),
  page,
});

export const adminMentorsQuerySchema = z.object({
  status: mentorStatusSchema.optional(),
  page,
});

export const adminMentorDecisionSchema = z
  .object({
    status: z.enum(['approved', 'rejected', 'paused']).optional(),
    featured: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).max(1000).optional(),
  })
  .refine((v) => v.status !== undefined || v.featured !== undefined || v.sortOrder !== undefined, {
    message: 'Nothing to update.',
  });

const adminMentorFields = mentorApplicationSchema.extend({
  headline: z.string().trim().max(120).default(''),
  linkedin: optionalUrl.default(null),
  status: z.enum(['approved', 'paused', 'pending']).default('approved'),
  featured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
});

/** Body of POST /admin/mentors: an admin adds a mentor who has not signed up (or has). */
export const adminMentorCreateSchema = adminMentorFields.extend({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  /** The admin confirms the mentor agreed to a public page; no page without it. */
  consent: z.literal(true),
});
export type AdminMentorCreateInput = z.input<typeof adminMentorCreateSchema>;

/** Body of PUT /admin/mentors/:memberId. Name and email stay with the member's account. */
export const adminMentorUpdateSchema = adminMentorFields;
export type AdminMentorUpdateInput = z.input<typeof adminMentorUpdateSchema>;

export interface AdminMentorDetail {
  memberId: string;
  name: string;
  email: string;
  handle: string;
  headline: string;
  linkedin: string | null;
  /** False for mentors added by an admin who have not created a password. */
  hasAccount: boolean;
  mentor: MentorProfile;
}

/** Mentorship requests: mentee asks, mentor answers, both give feedback once completed. */
export const MENTORSHIP_STATUSES = [
  'pending',
  'accepted',
  'declined',
  'completed',
  'cancelled',
] as const;
export type MentorshipStatus = (typeof MENTORSHIP_STATUSES)[number];

export const mentorshipRequestSchema = z.object({
  mentorId: z.uuid(),
  topic: z.string().trim().min(3).max(120),
  message: z.string().trim().min(20).max(1500),
});
export type MentorshipRequestInput = z.input<typeof mentorshipRequestSchema>;

export const mentorshipActionSchema = z.object({
  action: z.enum(['accept', 'decline', 'complete', 'cancel']),
  /** Optional note to the mentee (e.g. meeting link or why declined). */
  note: z.string().trim().max(500).optional(),
  scheduledFor: z.iso.datetime({ offset: true }).optional(),
});
export type MentorshipActionInput = z.input<typeof mentorshipActionSchema>;

export interface MentorshipRequest {
  id: string;
  status: MentorshipStatus;
  topic: string;
  message: string;
  note: string | null;
  scheduledFor: string | null;
  createdAt: string;
  respondedAt: string | null;
  completedAt: string | null;
  mentor: { id: string; name: string; handle: string };
  mentee: { id: string; name: string; handle: string };
  /** Whether the current viewer already left feedback for this request. */
  myFeedbackGiven: boolean;
}

// ─── Events ────────────────────────────────────────────────────────────────────────────────

export const EVENT_TYPES = [
  'meetup',
  'workshop',
  'webinar',
  'talk',
  'hackathon',
  'networking',
] as const;
export const EVENT_FORMATS = ['offline', 'online', 'hybrid'] as const;
export const EVENT_STATUSES = ['draft', 'published', 'cancelled'] as const;
export const REGISTRATION_STATUSES = [
  'registered',
  'waitlisted',
  'cancelled',
  'attended',
  'no_show',
] as const;
/** An event category slug. The defaults are EVENT_TYPES; admins can add more. */
export type EventType = string;
export const eventTypeSlug = z
  .string()
  .trim()
  .min(2)
  .max(20)
  .regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/);
export type EventFormat = (typeof EVENT_FORMATS)[number];
export type EventStatus = (typeof EVENT_STATUSES)[number];
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

const isoDate = z.iso.datetime({ offset: true });

const eventFields = {
  title: z.string().trim().min(3).max(150),
  slug: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z
      .string()
      .trim()
      .min(3)
      .max(120)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional(),
  ),
  summary: z.string().trim().max(300).default(''),
  description: z.string().max(20_000).default(''),
  type: eventTypeSlug.default('meetup'),
  format: z.enum(EVENT_FORMATS).default('offline'),
  location: z.string().trim().max(200).default(''),
  /** Shown only to registered members. */
  onlineUrl: optionalUrl.default(null),
  startsAt: isoDate,
  endsAt: isoDate,
  /** Null = unlimited. When full, new registrations go to the waitlist. */
  capacity: z
    .preprocess(emptyToNull, z.coerce.number().int().min(1).max(10_000).nullable())
    .default(null),
  registrationOpen: z.boolean().default(true),
  coverImageUrl: optionalUrl.default(null),
  language: languageSchema.default('az'),
  hostName: z.string().trim().max(100).default('Strativu Community'),
  status: z.enum(EVENT_STATUSES).default('draft'),
};

export const eventInputSchema = z
  .object(eventFields)
  .refine((event) => new Date(event.endsAt) > new Date(event.startsAt), {
    path: ['endsAt'],
    message: 'The end must be after the start.',
  });
export type EventInput = z.input<typeof eventInputSchema>;

export const eventUpdateSchema = z
  .object({
    title: eventFields.title.optional(),
    slug: eventFields.slug,
    summary: z.string().trim().max(300).optional(),
    description: z.string().max(20_000).optional(),
    type: eventTypeSlug.optional(),
    format: z.enum(EVENT_FORMATS).optional(),
    location: z.string().trim().max(200).optional(),
    onlineUrl: optionalUrl.optional(),
    startsAt: isoDate.optional(),
    endsAt: isoDate.optional(),
    capacity: z
      .preprocess(emptyToNull, z.coerce.number().int().min(1).max(10_000).nullable())
      .optional(),
    registrationOpen: z.boolean().optional(),
    coverImageUrl: optionalUrl.optional(),
    language: languageSchema.optional(),
    hostName: z.string().trim().max(100).optional(),
    status: z.enum(EVENT_STATUSES).optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Nothing to update.',
  });
export type EventUpdate = z.input<typeof eventUpdateSchema>;

export const eventsQuerySchema = z.object({
  when: z.enum(['upcoming', 'past']).default('upcoming'),
  page,
});

export interface EventSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  type: EventType;
  /** Display name of the event category in both languages. */
  typeName: { az: string; en: string };
  format: EventFormat;
  location: string;
  startsAt: string;
  endsAt: string;
  capacity: number | null;
  registered: number;
  waitlisted: number;
  registrationOpen: boolean;
  coverImageUrl: string | null;
  language: Language;
  hostName: string;
  status: EventStatus;
}

export interface EventDetail extends EventSummary {
  description: string;
  /** Only when the viewer is registered (or an admin). */
  onlineUrl: string | null;
  /** The viewer's registration, if signed in. */
  myRegistration: { status: RegistrationStatus; createdAt: string } | null;
  myFeedbackGiven: boolean;
  /** Average attendee rating after the event, when there is feedback. */
  rating: number | null;
  reviews: number;
}

export interface AdminEvent extends EventDetail {
  attended: number;
  cancelled: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventRegistrationItem {
  id: string;
  status: RegistrationStatus;
  createdAt: string;
  checkedInAt: string | null;
  member: { id: string; name: string; email: string; handle: string; segment: MemberSegment };
}

export const registrationActionSchema = z.object({
  status: z.enum(['attended', 'no_show', 'registered', 'cancelled']),
});

// ─── Feedback ──────────────────────────────────────────────────────────────────────────────

/** What the feedback is about. */
export const FEEDBACK_KINDS = ['event', 'mentor', 'mentee', 'platform'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const feedbackInputSchema = z
  .object({
    kind: z.enum(FEEDBACK_KINDS),
    /** Event id for "event", mentorship request id for "mentor"/"mentee", absent for "platform". */
    targetId: z.uuid().optional(),
    rating: z.coerce.number().int().min(1).max(5),
    /** Platform feedback only: 0–10 likelihood to recommend the community. */
    nps: z.coerce.number().int().min(0).max(10).optional(),
    comment: z.string().trim().max(1500).default(''),
    tags: z.array(z.string().trim().min(1).max(30)).max(8).default([]),
    /** Hide the author's name from everyone but admins. */
    anonymous: z.boolean().default(false),
  })
  .refine((value) => value.kind === 'platform' || value.targetId !== undefined, {
    path: ['targetId'],
    message: 'Say what the feedback is about.',
  });
export type FeedbackInput = z.input<typeof feedbackInputSchema>;

export interface FeedbackItem {
  id: string;
  kind: FeedbackKind;
  rating: number;
  nps: number | null;
  comment: string;
  tags: string[];
  anonymous: boolean;
  createdAt: string;
  author: { id: string; name: string } | null;
  target: { id: string; label: string } | null;
}

export const adminFeedbackQuerySchema = z.object({
  kind: z.enum(FEEDBACK_KINDS).optional(),
  maxRating: z.coerce.number().int().min(1).max(5).optional(),
  page,
});

export interface FeedbackSummary {
  kind: FeedbackKind;
  count: number;
  average: number | null;
  /** Count per star, index 0 = 1 star. */
  distribution: [number, number, number, number, number];
}

export interface FeedbackOverview {
  summaries: FeedbackSummary[];
  /** Net Promoter Score from platform feedback (−100…100), null without answers. */
  nps: number | null;
  npsResponses: number;
}

// ─── Gamification ──────────────────────────────────────────────────────────────────────────

/** Things that earn points. The amounts live in POINT_RULES so web and API agree. */
export const POINT_ACTIONS = [
  'signup',
  'profile_completed',
  'event_registered',
  'event_attended',
  'feedback_given',
  'post_published',
  'mentorship_completed',
  'mentor_session_given',
  'newsletter_confirmed',
] as const;
export type PointAction = (typeof POINT_ACTIONS)[number];

export const POINT_RULES: Record<PointAction, number> = {
  signup: 10,
  profile_completed: 20,
  event_registered: 5,
  event_attended: 30,
  feedback_given: 10,
  post_published: 50,
  mentorship_completed: 20,
  mentor_session_given: 40,
  newsletter_confirmed: 5,
};

/** Points needed to reach each level (index = level - 1). */
export const LEVEL_THRESHOLDS = [0, 50, 150, 300, 500, 800, 1200, 1700, 2300, 3000] as const;

export function levelFor(points: number): { level: number; current: number; next: number | null } {
  let level = 1;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i += 1) {
    if (points >= LEVEL_THRESHOLDS[i]!) level = i + 1;
  }
  return {
    level,
    current: LEVEL_THRESHOLDS[level - 1]!,
    next: LEVEL_THRESHOLDS[level] ?? null,
  };
}

export const BADGE_KEYS = [
  'early_member',
  'profile_complete',
  'first_event',
  'regular',
  'writer',
  'mentor',
  'mentee',
  'helpful',
] as const;
export type BadgeKey = (typeof BADGE_KEYS)[number];

/** Badges follow from a member's numbers, so they never drift out of sync. */
export function badgesFor(stats: {
  joinedAt: Date;
  profileComplete: boolean;
  eventsAttended: number;
  postsPublished: number;
  isMentor: boolean;
  mentoringReceived: number;
  feedbackGiven: number;
}): BadgeKey[] {
  const badges: BadgeKey[] = [];
  if (stats.joinedAt < new Date('2027-04-01T00:00:00Z')) badges.push('early_member');
  if (stats.profileComplete) badges.push('profile_complete');
  if (stats.eventsAttended >= 1) badges.push('first_event');
  if (stats.eventsAttended >= 5) badges.push('regular');
  if (stats.postsPublished >= 1) badges.push('writer');
  if (stats.isMentor) badges.push('mentor');
  if (stats.mentoringReceived >= 1) badges.push('mentee');
  if (stats.feedbackGiven >= 5) badges.push('helpful');
  return badges;
}

export interface PointsEntry {
  action: PointAction;
  points: number;
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  handle: string;
  name: string;
  headline: string;
  points: number;
  level: number;
}

export const leaderboardQuerySchema = z.object({
  period: z.enum(['all', '30d']).default('all'),
});

// ─── Member dashboard ──────────────────────────────────────────────────────────────────────

export interface MemberDashboard {
  points: number;
  level: { level: number; current: number; next: number | null };
  badges: BadgeKey[];
  profileCompleteness: number;
  handle: string;
  upcomingEvents: (EventSummary & { registrationStatus: RegistrationStatus })[];
  /** Past events attended without feedback yet. */
  feedbackDue: { kind: 'event' | 'mentor' | 'mentee'; targetId: string; label: string }[];
  mentorship: { asMentee: MentorshipRequest[]; asMentor: MentorshipRequest[] };
  mentorStatus: MentorStatus | null;
  recentPoints: PointsEntry[];
  submittedPosts: { id: string; title: string; status: string; slug: string }[];
}

// ─── Fine-grained product analytics ───────────────────────────────────────────────────────

/** UI events worth measuring (clicks, shares, form steps). Unknown names are rejected. */
export const TRACK_EVENTS = [
  'cta_click',
  'share_click',
  'signup_started',
  'event_view',
  'event_register_click',
  'mentor_view',
  'mentor_request_click',
  'profile_view',
  'blog_read_complete',
  'newsletter_form_view',
  'search',
  'filter',
  'theme_toggle',
  'language_switch',
  'outbound_click',
  'mentorship_pick_time',
  'mentorship_booked',
] as const;
export type TrackEventName = (typeof TRACK_EVENTS)[number];

export const trackEventSchema = z.object({
  name: z.enum(TRACK_EVENTS),
  path: z
    .string()
    .trim()
    .max(300)
    .regex(/^\/[^\s?#]*$/),
  /** Small flat properties only (e.g. { target: "linkedin", slug: "..." }). */
  props: z
    .record(z.string().max(40), z.union([z.string().max(200), z.number(), z.boolean()]))
    .refine((value) => Object.keys(value).length <= 8, { message: 'Too many properties.' })
    .default({}),
});
export type TrackEventInput = z.input<typeof trackEventSchema>;

export interface CommunityOverview {
  events: { upcoming: number; registrations30d: number; attendanceRate: number | null };
  mentorship: {
    mentors: number;
    pendingApplications: number;
    requests30d: number;
    completed30d: number;
  };
  feedback: { count30d: number; averageRating: number | null; nps: number | null };
  points: { awarded30d: number; activeEarners30d: number };
  topTrackEvents: { key: string; count: number }[];
  blog: { pendingReview: number };
}

export type MemberCardList = Paginated<MemberCard>;
export type MentorCardList = Paginated<MentorCard>;
export type EventList = Paginated<EventSummary>;
export type FeedbackList = Paginated<FeedbackItem>;
