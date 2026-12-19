import 'server-only';
import type { Language, MailStatus, NewsletterStats } from '@strativu/shared';
import { serverApi } from '@/lib/api/server';

/** Confirmed subscribers overall and per language, plus whether SMTP is configured. */
export async function campaignContext(): Promise<{
  recipients: Record<Language | 'all', number>;
  mail: MailStatus;
}> {
  const [stats, mail] = await Promise.all([
    serverApi<NewsletterStats>('/admin/newsletter/stats'),
    serverApi<MailStatus>('/admin/newsletter/status'),
  ]);
  return { recipients: { all: stats.confirmed, ...stats.confirmedByLanguage }, mail };
}
