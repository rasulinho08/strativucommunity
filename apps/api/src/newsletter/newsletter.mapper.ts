import type { NewsletterCampaign, NewsletterSubscriber } from '@strativu/shared';
import type {
  Member,
  NewsletterCampaign as CampaignRow,
  NewsletterSubscriber as SubscriberRow,
} from '#/generated/prisma/client.js';

export function toSubscriber(row: SubscriberRow): NewsletterSubscriber {
  return {
    id: row.id,
    email: row.email,
    status: row.status,
    language: row.language,
    source: row.source,
    isMember: row.memberId !== null,
    createdAt: row.createdAt.toISOString(),
    confirmedAt: row.confirmedAt?.toISOString() ?? null,
    unsubscribedAt: row.unsubscribedAt?.toISOString() ?? null,
  };
}

export function toCampaign(
  row: CampaignRow & { createdBy: Pick<Member, 'name'> | null },
): NewsletterCampaign {
  return {
    id: row.id,
    subject: row.subject,
    preheader: row.preheader,
    content: row.content,
    language: row.language,
    status: row.status,
    recipients: row.recipients,
    sent: row.sent,
    failed: row.failed,
    createdByName: row.createdBy?.name ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    sentAt: row.sentAt?.toISOString() ?? null,
    lastError: row.lastError,
  };
}
