import { z } from 'zod';

/**
 * Body of POST /analytics/collect, sent by the site on each page view. Cookie-free: no
 * identifier is stored in the browser. The API turns IP + User-Agent into a hash that changes
 * every day, so visitors can be counted per day but never followed over time.
 */
export const collectPageViewSchema = z.object({
  /** Path without query string or locale-independent parts removed: "/az/blog/my-post". */
  path: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .regex(/^\/[^\s?#]*$/),
  /** document.referrer; only its host is stored. */
  referrer: z.string().max(1000).optional(),
  utmSource: z.string().trim().max(200).optional(),
  utmMedium: z.string().trim().max(200).optional(),
  utmCampaign: z.string().trim().max(200).optional(),
  /** Page locale. */
  language: z.string().trim().max(10).optional(),
  /** Screen width in CSS px, used only to tell phones from desktops when the UA is vague. */
  screenWidth: z.coerce.number().int().min(0).max(20_000).optional(),
});
export type CollectPageViewInput = z.input<typeof collectPageViewSchema>;

export const ANALYTICS_RANGES = ['24h', '7d', '30d', '90d', '365d'] as const;
export const analyticsRangeSchema = z.enum(ANALYTICS_RANGES);
export type AnalyticsRange = z.infer<typeof analyticsRangeSchema>;

export const analyticsQuerySchema = z.object({
  range: analyticsRangeSchema.default('30d'),
});
export type AnalyticsQuery = z.input<typeof analyticsQuerySchema>;

export interface CountRow {
  key: string;
  count: number;
}

export interface TimePoint {
  /** ISO start of the bucket (hour for 24h, day otherwise, UTC). */
  t: string;
  views: number;
  visitors: number;
  signups: number;
}

/** GET /admin/analytics/overview */
export interface AnalyticsOverview {
  range: AnalyticsRange;
  generatedAt: string;
  /** Visitors with a page view in the last ONLINE_WINDOW_MINUTES minutes. */
  visitorsOnline: number;
  /** Signed-in members active in the last ONLINE_WINDOW_MINUTES minutes. */
  membersOnline: number;
  totals: {
    views: number;
    /** Sum of daily unique visitors over the range. */
    visitors: number;
    signups: number;
    logins: number;
    failedLogins: number;
    newsletterSubscribers: number;
  };
  /** Same totals for the previous period of equal length, for the trend arrows. */
  previous: {
    views: number;
    visitors: number;
    signups: number;
  };
  /** Members with a session used in the last 1 / 7 / 30 days. */
  activeMembers: { day: number; week: number; month: number };
  series: TimePoint[];
  topPages: CountRow[];
  referrers: CountRow[];
  utmSources: CountRow[];
  utmCampaigns: CountRow[];
  devices: CountRow[];
  browsers: CountRow[];
  os: CountRow[];
  countries: CountRow[];
  languages: CountRow[];
}

/** GET /admin/analytics/live: what is happening right now. */
export interface LiveActivity {
  generatedAt: string;
  visitorsOnline: number;
  membersOnline: number;
  /** Page views in the last 30 minutes, newest first. */
  recentViews: {
    path: string;
    createdAt: string;
    device: string;
    country: string | null;
    referrerHost: string | null;
  }[];
  /** Members active right now. */
  onlineMembers: { id: string; name: string; lastUsedAt: string; device: string }[];
}
