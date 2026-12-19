import { z } from 'zod';
import type { Paginated } from './admin.js';
import { languageSchema, type Language } from './enums.js';

export const SUBSCRIBER_STATUSES = ['pending', 'confirmed', 'unsubscribed'] as const;
export const subscriberStatusSchema = z.enum(SUBSCRIBER_STATUSES);
export type SubscriberStatus = z.infer<typeof subscriberStatusSchema>;

export const CAMPAIGN_STATUSES = ['draft', 'sending', 'sent', 'failed'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());

/** Body of POST /newsletter/subscribe. A confirmation email is sent (double opt-in). */
export const newsletterSubscribeSchema = z.object({
  email,
  language: languageSchema,
  /** Must be literally true: the person agreed to receive the newsletter. */
  consent: z.literal(true),
  /** Where the form was (footer, blog, signup …). */
  source: z.string().trim().max(50).optional(),
});
export type NewsletterSubscribeInput = z.input<typeof newsletterSubscribeSchema>;

/** Body of POST /newsletter/confirm and /newsletter/unsubscribe (token from the email link). */
export const newsletterTokenSchema = z.object({
  token: z
    .string()
    .trim()
    .min(20)
    .max(200)
    .regex(/^[A-Za-z0-9_-]+$/),
});

export const adminSubscribersQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: subscriberStatusSchema.optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type AdminSubscribersQuery = z.input<typeof adminSubscribersQuerySchema>;

export interface NewsletterSubscriber {
  id: string;
  email: string;
  status: SubscriberStatus;
  language: Language;
  source: string | null;
  isMember: boolean;
  createdAt: string;
  confirmedAt: string | null;
  unsubscribedAt: string | null;
}

export interface NewsletterStats {
  confirmed: number;
  /** Confirmed subscribers per newsletter language. */
  confirmedByLanguage: Record<Language, number>;
  pending: number;
  unsubscribed: number;
  newLast30Days: number;
}

/** Body of POST /admin/newsletter/campaigns and PATCH …/:id */
export const campaignInputSchema = z.object({
  subject: z.string().trim().min(3).max(150),
  /** Short line shown next to the subject in inboxes. */
  preheader: z.string().trim().max(150).default(''),
  /** Markdown. Rendered to email-safe HTML on send. */
  content: z.string().trim().min(10).max(50_000),
  /** Send only to subscribers of this language; null = everyone. */
  language: languageSchema.nullable().default(null),
});
export type CampaignInput = z.input<typeof campaignInputSchema>;

export const campaignUpdateSchema = z
  .object({
    subject: z.string().trim().min(3).max(150).optional(),
    preheader: z.string().trim().max(150).optional(),
    content: z.string().trim().min(10).max(50_000).optional(),
    language: languageSchema.nullable().optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Nothing to update.',
  });
export type CampaignUpdate = z.input<typeof campaignUpdateSchema>;

/** Body of POST /admin/newsletter/campaigns/:id/test */
export const campaignTestSchema = z.object({ email });

export interface NewsletterCampaign {
  id: string;
  subject: string;
  preheader: string;
  content: string;
  language: Language | null;
  status: CampaignStatus;
  recipients: number;
  sent: number;
  failed: number;
  createdByName: string | null;
  createdAt: string;
  updatedAt: string;
  sentAt: string | null;
  lastError: string | null;
}

export type NewsletterSubscriberList = Paginated<NewsletterSubscriber>;
export type NewsletterCampaignList = Paginated<Omit<NewsletterCampaign, 'content'>>;

/** GET /admin/newsletter/status: whether email sending is configured on the server. */
export interface MailStatus {
  configured: boolean;
  from: string | null;
}
