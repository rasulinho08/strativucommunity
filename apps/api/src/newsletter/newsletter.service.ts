import { HttpStatus, Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import {
  ADMIN_PAGE_SIZE,
  LANGUAGES,
  type Language,
  type MailStatus,
  type NewsletterCampaign,
  type NewsletterCampaignList,
  type NewsletterStats,
  type NewsletterSubscriberList,
  type adminSubscribersQuerySchema,
  type campaignInputSchema,
  type campaignUpdateSchema,
  type newsletterSubscribeSchema,
} from '@strativu/shared';
import type { z } from 'zod';
import { ApiException } from '#/common/api.exception.js';
import { AppConfigService } from '#/config/app-config.service.js';
import type { Member, Prisma } from '#/generated/prisma/client.js';
import { MailService, type OutgoingMail } from '#/mail/mail.service.js';
import {
  buttonHtml,
  emailLayout,
  escapeHtml,
  mailCopy,
  markdownToEmailHtml,
  markdownToText,
} from '#/mail/templates.js';
import { PointsService } from '#/gamification/points.service.js';
import { PrismaService } from '#/prisma/prisma.service.js';
import { toCampaign, toSubscriber } from './newsletter.mapper.js';
import { newConfirmToken, readUnsubscribeToken, sha256, unsubscribeToken } from './tokens.js';

const DAY_MS = 24 * 60 * 60 * 1000;
/** A confirmation link works for a week. */
const CONFIRM_TTL_MS = 7 * DAY_MS;
/** Don't send another confirmation email to the same address within this time. */
const RESEND_COOLDOWN_MS = 5 * 60 * 1000;
const SEND_BATCH = 50;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function paged<T>(items: T[], total: number, page: number) {
  return {
    items,
    page,
    pageSize: ADMIN_PAGE_SIZE,
    total,
    totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
  };
}

function invalidToken(): ApiException {
  return new ApiException(
    HttpStatus.BAD_REQUEST,
    'NEWSLETTER_TOKEN_INVALID',
    'This link is invalid or has expired.',
  );
}

@Injectable()
export class NewsletterService implements OnApplicationBootstrap {
  private readonly logger = new Logger(NewsletterService.name);
  private readonly secret: string;
  private readonly siteUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly appConfig: AppConfigService,
    private readonly points: PointsService,
  ) {
    this.secret = appConfig.get('APP_SECRET');
    this.siteUrl = appConfig.get('PUBLIC_SITE_URL').replace(/\/$/, '');
  }

  /** A send interrupted by a restart can't resume safely; mark it so admins see it. */
  async onApplicationBootstrap(): Promise<void> {
    await this.prisma.newsletterCampaign
      .updateMany({
        where: { status: 'sending' },
        data: { status: 'failed', lastError: 'Sending was interrupted by a server restart.' },
      })
      .catch(() => undefined);
  }

  // --- public -----------------------------------------------------------------------------

  /**
   * Double opt-in. Always answers the same way, whatever the address's state, so the form
   * can't be used to find out who is subscribed.
   */
  async subscribe(input: z.output<typeof newsletterSubscribeSchema>): Promise<void> {
    const existing = await this.prisma.newsletterSubscriber.findUnique({
      where: { email: input.email },
    });
    if (existing?.status === 'confirmed') return;
    if (
      existing?.status === 'pending' &&
      existing.confirmSentAt &&
      Date.now() - existing.confirmSentAt.getTime() < RESEND_COOLDOWN_MS
    ) {
      return;
    }

    const member = await this.prisma.member.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    const { token, hash } = newConfirmToken();
    const now = new Date();
    const data = {
      status: 'pending' as const,
      language: input.language,
      source: input.source ?? null,
      memberId: member?.id ?? null,
      confirmTokenHash: hash,
      confirmSentAt: now,
      consentAt: now,
      unsubscribedAt: null,
    };
    await this.prisma.newsletterSubscriber.upsert({
      where: { email: input.email },
      create: { email: input.email, ...data },
      update: data,
    });
    await this.sendConfirmation(input.email, input.language, token);
  }

  async confirm(token: string): Promise<{ email: string }> {
    const row = await this.prisma.newsletterSubscriber.findUnique({
      where: { confirmTokenHash: sha256(token) },
    });
    if (!row || !row.confirmSentAt || Date.now() - row.confirmSentAt.getTime() > CONFIRM_TTL_MS) {
      throw invalidToken();
    }
    await this.prisma.newsletterSubscriber.update({
      where: { id: row.id },
      data: { status: 'confirmed', confirmedAt: new Date(), confirmTokenHash: null },
    });
    if (row.memberId) await this.points.award(row.memberId, 'newsletter_confirmed');
    return { email: row.email };
  }

  /** Idempotent: unsubscribing twice is fine. */
  async unsubscribe(token: string): Promise<{ email: string }> {
    const id = readUnsubscribeToken(this.secret, token);
    if (!id) throw invalidToken();
    const row = await this.prisma.newsletterSubscriber.findUnique({ where: { id } });
    if (!row) throw invalidToken();
    if (row.status !== 'unsubscribed') {
      await this.prisma.newsletterSubscriber.update({
        where: { id },
        data: { status: 'unsubscribed', unsubscribedAt: new Date(), confirmTokenHash: null },
      });
    }
    return { email: row.email };
  }

  // --- admin: subscribers -----------------------------------------------------------------

  mailStatus(): MailStatus {
    return { configured: this.mail.configured, from: this.mail.from };
  }

  async stats(): Promise<NewsletterStats> {
    const [confirmed, pending, unsubscribed, newLast30Days, byLanguage] = await Promise.all([
      this.prisma.newsletterSubscriber.count({ where: { status: 'confirmed' } }),
      this.prisma.newsletterSubscriber.count({ where: { status: 'pending' } }),
      this.prisma.newsletterSubscriber.count({ where: { status: 'unsubscribed' } }),
      this.prisma.newsletterSubscriber.count({
        where: { status: 'confirmed', confirmedAt: { gte: new Date(Date.now() - 30 * DAY_MS) } },
      }),
      this.prisma.newsletterSubscriber.groupBy({
        by: ['language'],
        where: { status: 'confirmed' },
        _count: { _all: true },
      }),
    ]);
    const confirmedByLanguage = Object.fromEntries(LANGUAGES.map((l) => [l, 0])) as Record<
      Language,
      number
    >;
    for (const row of byLanguage) confirmedByLanguage[row.language] = row._count._all;
    return { confirmed, confirmedByLanguage, pending, unsubscribed, newLast30Days };
  }

  private subscriberWhere(
    query: Pick<z.output<typeof adminSubscribersQuerySchema>, 'q' | 'status'>,
  ): Prisma.NewsletterSubscriberWhereInput {
    return {
      ...(query.status ? { status: query.status } : {}),
      ...(query.q ? { email: { contains: query.q.toLowerCase() } } : {}),
    };
  }

  async subscribers(
    query: z.output<typeof adminSubscribersQuerySchema>,
  ): Promise<NewsletterSubscriberList> {
    const where = this.subscriberWhere(query);
    const [total, rows] = await Promise.all([
      this.prisma.newsletterSubscriber.count({ where }),
      this.prisma.newsletterSubscriber.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
      }),
    ]);
    return paged(rows.map(toSubscriber), total, query.page);
  }

  async exportCsv(
    query: Pick<z.output<typeof adminSubscribersQuerySchema>, 'q' | 'status'>,
  ): Promise<string> {
    const rows = await this.prisma.newsletterSubscriber.findMany({
      where: this.subscriberWhere(query),
      orderBy: { createdAt: 'desc' },
    });
    const cell = (value: string | null) => {
      const text = value ?? '';
      // Neutralise spreadsheet formulas (CSV injection) and quote everything.
      const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = [
      'email',
      'status',
      'language',
      'source',
      'member',
      'created_at',
      'confirmed_at',
      'unsubscribed_at',
    ];
    const lines = rows.map((row) =>
      [
        row.email,
        row.status,
        row.language,
        row.source,
        row.memberId ? 'yes' : 'no',
        row.createdAt.toISOString(),
        row.confirmedAt?.toISOString() ?? null,
        row.unsubscribedAt?.toISOString() ?? null,
      ]
        .map(cell)
        .join(','),
    );
    return `\uFEFF${[header.join(','), ...lines].join('\r\n')}\r\n`;
  }

  /** Erase a subscriber completely (right to erasure). Returns the email for the audit log. */
  async deleteSubscriber(id: string): Promise<string> {
    const row = await this.prisma.newsletterSubscriber.findUnique({ where: { id } });
    if (!row) throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Subscriber not found.');
    await this.prisma.newsletterSubscriber.delete({ where: { id } });
    return row.email;
  }

  // --- admin: campaigns -------------------------------------------------------------------

  async campaigns(page: number): Promise<NewsletterCampaignList> {
    const [total, rows] = await Promise.all([
      this.prisma.newsletterCampaign.count(),
      this.prisma.newsletterCampaign.findMany({
        include: { createdBy: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
      }),
    ]);
    return paged(
      rows.map((row) => {
        const { content: _content, ...rest } = toCampaign(row);
        return rest;
      }),
      total,
      page,
    );
  }

  async campaign(id: string): Promise<NewsletterCampaign> {
    return toCampaign(await this.findCampaign(id));
  }

  async createCampaign(
    actor: Member,
    input: z.output<typeof campaignInputSchema>,
  ): Promise<NewsletterCampaign> {
    const row = await this.prisma.newsletterCampaign.create({
      data: { ...input, createdById: actor.id },
      include: { createdBy: { select: { name: true } } },
    });
    return toCampaign(row);
  }

  async updateCampaign(
    id: string,
    changes: z.output<typeof campaignUpdateSchema>,
  ): Promise<NewsletterCampaign> {
    const current = await this.findCampaign(id);
    if (current.status !== 'draft') throw notEditable();
    const row = await this.prisma.newsletterCampaign.update({
      where: { id },
      data: Object.fromEntries(Object.entries(changes).filter(([, v]) => v !== undefined)),
      include: { createdBy: { select: { name: true } } },
    });
    return toCampaign(row);
  }

  async deleteCampaign(id: string): Promise<string> {
    const current = await this.findCampaign(id);
    if (current.status === 'sending') throw notEditable();
    await this.prisma.newsletterCampaign.delete({ where: { id } });
    return current.subject;
  }

  /** Send the campaign to one address (for checking how it looks). */
  async sendTest(id: string, to: string): Promise<void> {
    this.assertMail();
    const campaign = await this.findCampaign(id);
    const language: Language = campaign.language ?? 'az';
    await this.mail.send({
      ...this.renderCampaign(campaign, language, null, `[TEST] ${campaign.subject}`),
      to,
    });
  }

  /**
   * Start sending to every confirmed subscriber (of the campaign's language, if set). Runs in
   * the background; the admin page polls the counters. Only drafts can be sent, once.
   */
  async startSend(id: string): Promise<NewsletterCampaign> {
    this.assertMail();
    const where = await this.recipientWhere(id);
    const recipients = await this.prisma.newsletterSubscriber.count({ where });
    // Atomic draft → sending, so two clicks can't send twice.
    const { count } = await this.prisma.newsletterCampaign.updateMany({
      where: { id, status: 'draft' },
      data: { status: 'sending', recipients, sent: 0, failed: 0, lastError: null },
    });
    if (count === 0) throw notEditable();
    void this.runSend(id, where).catch((error: unknown) => {
      this.logger.error(`Campaign ${id} crashed: ${String(error)}`);
    });
    return this.campaign(id);
  }

  private async recipientWhere(id: string): Promise<Prisma.NewsletterSubscriberWhereInput> {
    const campaign = await this.findCampaign(id);
    return { status: 'confirmed', ...(campaign.language ? { language: campaign.language } : {}) };
  }

  private async runSend(id: string, where: Prisma.NewsletterSubscriberWhereInput): Promise<void> {
    const campaign = await this.findCampaign(id);
    const delay = this.appConfig.get('MAIL_SEND_DELAY_MS');
    let sent = 0;
    let failed = 0;
    let cursor: string | undefined;
    let lastError: string | null = null;

    for (;;) {
      const batch = await this.prisma.newsletterSubscriber.findMany({
        where,
        orderBy: { id: 'asc' },
        take: SEND_BATCH,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      });
      if (batch.length === 0) break;
      for (const subscriber of batch) {
        try {
          await this.mail.send({
            ...this.renderCampaign(campaign, subscriber.language, subscriber.id),
            to: subscriber.email,
          });
          sent += 1;
        } catch (error) {
          failed += 1;
          lastError = String(error).slice(0, 500);
        }
        if ((sent + failed) % 10 === 0) {
          await this.prisma.newsletterCampaign.update({ where: { id }, data: { sent, failed } });
        }
        if (delay) await sleep(delay);
      }
      cursor = batch.at(-1)?.id;
    }

    await this.prisma.newsletterCampaign.update({
      where: { id },
      data: {
        sent,
        failed,
        lastError,
        status: sent === 0 && failed > 0 ? 'failed' : 'sent',
        sentAt: new Date(),
      },
    });
    this.logger.log(`Campaign ${id} finished: ${sent} sent, ${failed} failed.`);
  }

  private renderCampaign(
    campaign: { subject: string; preheader: string; content: string },
    language: Language,
    subscriberId: string | null,
    subject = campaign.subject,
  ): OutgoingMail {
    const unsubscribeUrl = subscriberId
      ? `${this.siteUrl}/${language}/newsletter/unsubscribe?token=${unsubscribeToken(this.secret, subscriberId)}`
      : `${this.siteUrl}/${language}/newsletter/unsubscribe`;
    const oneClick = subscriberId
      ? `${this.siteUrl}/api/v1/newsletter/unsubscribe/${unsubscribeToken(this.secret, subscriberId)}`
      : null;
    return {
      to: '',
      subject,
      html: emailLayout({
        language,
        siteUrl: this.siteUrl,
        preheader: campaign.preheader,
        bodyHtml: markdownToEmailHtml(campaign.content),
        unsubscribeUrl,
      }),
      text: `${markdownToText(campaign.content)}\n\n---\n${mailCopy(language).unsubscribe}: ${unsubscribeUrl}\n`,
      headers: oneClick
        ? ({
            'List-Unsubscribe': `<${oneClick}>, <mailto:contact@strativu.com?subject=unsubscribe>`,
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          } satisfies Record<string, string>)
        : {},
    };
  }

  private async sendConfirmation(email: string, language: Language, token: string): Promise<void> {
    if (!this.mail.configured) {
      this.logger.warn('Newsletter sign-up stored as pending: SMTP is not configured.');
      return;
    }
    const copy = mailCopy(language);
    const url = `${this.siteUrl}/${language}/newsletter/confirm?token=${token}`;
    await this.mail.trySend({
      to: email,
      subject: copy.confirmSubject,
      html: emailLayout({
        language,
        siteUrl: this.siteUrl,
        preheader: copy.confirmTitle,
        bodyHtml: `<h1 style="margin:0 0 12px;font-size:22px">${copy.confirmTitle}</h1><p style="margin:0">${copy.confirmBody}</p>${buttonHtml(url, copy.confirmButton)}<p style="margin:0;font-size:13px;color:#4b566a">${copy.linkFallback}<br><a href="${escapeHtml(url)}" style="color:#0a6fe0;word-break:break-all">${escapeHtml(url)}</a></p>`,
      }),
      text: `${copy.confirmTitle}\n\n${copy.confirmBody}\n\n${url}\n`,
    });
  }

  private assertMail(): void {
    if (!this.mail.configured) {
      throw new ApiException(
        HttpStatus.SERVICE_UNAVAILABLE,
        'MAIL_NOT_CONFIGURED',
        'Email sending is not configured on the server (SMTP_HOST).',
      );
    }
  }

  private async findCampaign(id: string) {
    const row = await this.prisma.newsletterCampaign.findUnique({
      where: { id },
      include: { createdBy: { select: { name: true } } },
    });
    if (!row) throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Campaign not found.');
    return row;
  }
}

function notEditable(): ApiException {
  return new ApiException(
    HttpStatus.CONFLICT,
    'CAMPAIGN_NOT_EDITABLE',
    'Only drafts can be changed or sent.',
  );
}
