import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type {
  ActiveSessionList,
  AnalyticsOverview,
  ApiErrorResponse,
  AuditLogList,
  AuthEventList,
  LiveActivity,
  MemberActivity,
  NewsletterCampaign,
  NewsletterStats,
  NewsletterSubscriberList,
  SessionUser,
} from '@strativu/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '#/app.module.js';
import { configureApp } from '#/app.setup.js';
import { AppConfigService } from '#/config/app-config.service.js';
import { sha256, unsubscribeToken } from '#/newsletter/tokens.js';
import { PrismaService } from '#/prisma/prisma.service.js';

/**
 * Activity log, sessions, analytics, newsletter and the audit trail against the configured
 * database. Only e2e rows are touched and they are cleaned up.
 */
const DOMAIN = '@e2e-platform.strativu.test';
const ADMIN = 'admin@e2e.strativu.test';
const CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const E2E_PATH = '/az/e2e-platform-test';

describe('activity, analytics, newsletter (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let secret: string;
  const server = () => app.getHttpServer();
  const admin = () => request.agent(server());
  let adminAgent: ReturnType<typeof admin>;

  const cleanup = async () => {
    await prisma.member.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await prisma.authEvent.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await prisma.newsletterSubscriber.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await prisma.newsletterCampaign.deleteMany({ where: { subject: { startsWith: '[e2e]' } } });
    await prisma.pageView.deleteMany({ where: { path: { startsWith: E2E_PATH } } });
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    secret = app.get(AppConfigService).get('APP_SECRET');
    await cleanup();

    adminAgent = admin();
    const signedUp = await adminAgent.post('/api/v1/auth/signup').send({
      name: 'E2E Admin',
      email: ADMIN,
      segment: 'founder',
      interests: [],
      language: 'en',
      consent: true,
      password: 'correct horse battery',
    });
    if (signedUp.status === 409) {
      await adminAgent
        .post('/api/v1/auth/login')
        .send({ email: ADMIN, password: 'correct horse battery' })
        .expect(200);
    }
  });

  afterAll(async () => {
    if (prisma) {
      await cleanup();
      await prisma.member.deleteMany({ where: { email: ADMIN } });
    }
    await app?.close();
  });

  it('records sign-up, failed login, login and logout with device and masked IP', async () => {
    const agent = request.agent(server());
    const email = `activity${DOMAIN}`;
    const created = await agent
      .post('/api/v1/auth/signup')
      .set('User-Agent', IPHONE)
      .send({
        name: 'Aysel Məmmədova',
        email,
        segment: 'student',
        interests: [],
        language: 'az',
        consent: true,
        password: 'correct horse battery',
      })
      .expect(201);
    const member = created.body as SessionUser;

    await request(server())
      .post('/api/v1/auth/login')
      .set('User-Agent', CHROME)
      .send({ email, password: 'wrong password' })
      .expect(401);
    await agent.post('/api/v1/auth/logout').set('User-Agent', IPHONE).expect(204);
    await agent
      .post('/api/v1/auth/login')
      .set('User-Agent', CHROME)
      .send({ email, password: 'correct horse battery' })
      .expect(200);

    const events = await adminAgent
      .get(`/api/v1/admin/activity/events?memberId=${member.id}`)
      .expect(200);
    const list = events.body as AuthEventList;
    expect(list.items.map((e) => e.type)).toEqual([
      'login_success',
      'logout',
      'login_failed',
      'signup',
    ]);
    const signup = list.items.at(-1)!;
    expect(signup).toMatchObject({ device: 'mobile', os: 'iOS', browser: 'Safari', email });
    expect(signup.ipMasked).toMatch(/(\.0|::)$/);
    expect(list.items[0]).toMatchObject({ device: 'desktop', browser: 'Chrome' });

    const failedOnly = await adminAgent
      .get(`/api/v1/admin/activity/events?type=login_failed&q=activity`)
      .expect(200);
    expect((failedOnly.body as AuthEventList).items.some((e) => e.email === email)).toBe(true);

    // Failed logins for unknown emails are logged too (to spot attacks), without a member.
    await request(server())
      .post('/api/v1/auth/login')
      .send({ email: `ghost${DOMAIN}`, password: 'x' })
      .expect(401);
    const ghost = await prisma.authEvent.findFirst({ where: { email: `ghost${DOMAIN}` } });
    expect(ghost).toMatchObject({ type: 'login_failed', memberId: null });
  });

  it('lists live sessions and lets an admin sign a member out, with an audit entry', async () => {
    const agent = request.agent(server());
    const email = `sessions${DOMAIN}`;
    const created = await agent
      .post('/api/v1/auth/signup')
      .set('User-Agent', CHROME)
      .send({
        name: 'Session Person',
        email,
        segment: 'developer',
        interests: [],
        language: 'en',
        consent: true,
        password: 'correct horse battery',
      })
      .expect(201);
    const memberId = (created.body as SessionUser).id;

    const sessions = await adminAgent
      .get(`/api/v1/admin/activity/sessions?memberId=${memberId}&onlineOnly=true`)
      .expect(200);
    const mine = (sessions.body as ActiveSessionList).items;
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ memberEmail: email, online: true, browser: 'Chrome' });

    const activity = await adminAgent.get(`/api/v1/admin/activity/members/${memberId}`).expect(200);
    expect((activity.body as MemberActivity).sessions).toHaveLength(1);

    await adminAgent.delete(`/api/v1/admin/activity/sessions/${mine[0]!.id}`).expect(204);
    await agent.get('/api/v1/auth/me').expect(401);

    const audit = await adminAgent
      .get('/api/v1/admin/activity/audit?action=session.revoke')
      .expect(200);
    expect((audit.body as AuditLogList).items[0]).toMatchObject({
      action: 'session.revoke',
      targetLabel: email,
      actorName: 'E2E Admin',
    });

    // Members can't read the activity log.
    const member = request.agent(server());
    await member
      .post('/api/v1/auth/login')
      .send({ email, password: 'correct horse battery' })
      .expect(200);
    await member.get('/api/v1/admin/activity/events').expect(403);
    await member.get('/api/v1/admin/analytics/overview').expect(403);
  });

  it('collects anonymous page views and reports them, skipping bots and opt-outs', async () => {
    const view = (
      ua: string,
      extra: Record<string, unknown> = {},
      headers: Record<string, string> = {},
    ) =>
      request(server())
        .post('/api/v1/analytics/collect')
        .set('User-Agent', ua)
        .set(headers)
        .send({
          path: `${E2E_PATH}/`,
          referrer: 'https://www.linkedin.com/feed',
          utmSource: 'LinkedIn',
          language: 'az',
          ...extra,
        });

    await view(CHROME).expect(204);
    await view(CHROME).expect(204);
    await view(IPHONE).expect(204);
    await view('Mozilla/5.0 (compatible; Googlebot/2.1)').expect(204);
    await view(CHROME, {}, { DNT: '1' }).expect(204);
    await view(CHROME, { path: 'not-a-path' }).expect(400);

    const rows = await prisma.pageView.findMany({ where: { path: { startsWith: E2E_PATH } } });
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({
      path: E2E_PATH,
      referrerHost: 'linkedin.com',
      utmSource: 'linkedin',
    });
    expect(new Set(rows.map((r) => r.visitorHash)).size).toBe(2);
    // Nothing identifying is stored.
    expect(JSON.stringify(rows)).not.toMatch(/127\.0\.0\.1|::1|Chrome\/131/);

    const overview = await adminAgent.get('/api/v1/admin/analytics/overview?range=24h').expect(200);
    const data = overview.body as AnalyticsOverview;
    expect(data.totals.views).toBeGreaterThanOrEqual(3);
    expect(data.series).toHaveLength(25);
    expect(data.topPages.find((p) => p.key === E2E_PATH)?.count).toBe(3);
    expect(data.referrers.some((r) => r.key === 'linkedin.com')).toBe(true);
    expect(data.devices.map((d) => d.key)).toEqual(expect.arrayContaining(['desktop', 'mobile']));
    expect(data.membersOnline).toBeGreaterThanOrEqual(1);

    const live = await adminAgent.get('/api/v1/admin/analytics/live').expect(200);
    expect((live.body as LiveActivity).recentViews.some((v) => v.path === E2E_PATH)).toBe(true);

    await adminAgent.get('/api/v1/admin/analytics/overview?range=1y').expect(400);
  });

  it('runs double opt-in: subscribe, confirm, unsubscribe, one-click, erase', async () => {
    const email = `reader${DOMAIN}`;
    const subscribe = () =>
      request(server())
        .post('/api/v1/newsletter/subscribe')
        .send({ email: email.toUpperCase(), language: 'az', consent: true, source: 'footer' });

    const first = await subscribe().expect(202);
    expect(first.body).toEqual({ status: 'pending' });
    let row = await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { email } });
    expect(row).toMatchObject({ status: 'pending', source: 'footer' });
    expect(row.confirmTokenHash).toMatch(/^[0-9a-f]{64}$/);

    await request(server())
      .post('/api/v1/newsletter/subscribe')
      .send({ email, language: 'az', consent: false })
      .expect(400);

    // The real token only exists in the email; plant a known one.
    const token = 'e2e-confirm-token-0123456789abcdefghij';
    await prisma.newsletterSubscriber.update({
      where: { email },
      data: { confirmTokenHash: sha256(token) },
    });
    const bad = await request(server())
      .post('/api/v1/newsletter/confirm')
      .send({ token: 'wrong-token-0123456789abcdefghijk' });
    expect((bad.body as ApiErrorResponse).error.code).toBe('NEWSLETTER_TOKEN_INVALID');
    await request(server()).post('/api/v1/newsletter/confirm').send({ token }).expect(200);
    row = await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { email } });
    expect(row).toMatchObject({ status: 'confirmed', confirmTokenHash: null });

    // Subscribing again changes nothing and reveals nothing.
    expect((await subscribe().expect(202)).body).toEqual({ status: 'pending' });
    expect((await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { email } })).status).toBe(
      'confirmed',
    );

    const stats = await adminAgent.get('/api/v1/admin/newsletter/stats').expect(200);
    expect((stats.body as NewsletterStats).confirmed).toBeGreaterThanOrEqual(1);
    const list = await adminAgent
      .get(`/api/v1/admin/newsletter/subscribers?q=reader${DOMAIN}`)
      .expect(200);
    expect((list.body as NewsletterSubscriberList).items).toHaveLength(1);
    const csv = await adminAgent.get('/api/v1/admin/newsletter/subscribers/export.csv').expect(200);
    expect(csv.text).toContain(email);

    const unsub = unsubscribeToken(secret, row.id);
    await request(server())
      .post('/api/v1/newsletter/unsubscribe')
      .send({ token: unsub })
      .expect(200);
    await request(server()).post(`/api/v1/newsletter/unsubscribe/${unsub}`).expect(204);
    expect((await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { email } })).status).toBe(
      'unsubscribed',
    );
    const forged = await request(server())
      .post('/api/v1/newsletter/unsubscribe')
      .send({ token: `${unsub.slice(0, 63)}${unsub.endsWith('a') ? 'b' : 'a'}` });
    expect(forged.status).toBe(400);

    await adminAgent.delete(`/api/v1/admin/newsletter/subscribers/${row.id}`).expect(204);
    expect(await prisma.newsletterSubscriber.count({ where: { email } })).toBe(0);
  });

  it('manages campaign drafts and refuses to send without SMTP', async () => {
    const created = await adminAgent
      .post('/api/v1/admin/newsletter/campaigns')
      .send({ subject: '[e2e] Dekabr xəbərləri', content: '# Salam\n\nYeni tədbirlər haqqında.' })
      .expect(201);
    const campaign = created.body as NewsletterCampaign;
    expect(campaign).toMatchObject({ status: 'draft', language: null, createdByName: 'E2E Admin' });

    const edited = await adminAgent
      .patch(`/api/v1/admin/newsletter/campaigns/${campaign.id}`)
      .send({ language: 'az', preheader: 'Qısa' })
      .expect(200);
    expect(edited.body as NewsletterCampaign).toMatchObject({ language: 'az', preheader: 'Qısa' });

    const status = await adminAgent.get('/api/v1/admin/newsletter/status').expect(200);
    if (!(status.body as { configured: boolean }).configured) {
      const send = await adminAgent.post(`/api/v1/admin/newsletter/campaigns/${campaign.id}/send`);
      expect(send.status).toBe(503);
      expect((send.body as ApiErrorResponse).error.code).toBe('MAIL_NOT_CONFIGURED');
    }

    await adminAgent.delete(`/api/v1/admin/newsletter/campaigns/${campaign.id}`).expect(204);
    const audit = await adminAgent.get('/api/v1/admin/activity/audit').expect(200);
    const actions = (audit.body as AuditLogList).items.map((i) => i.action);
    expect(actions).toEqual(
      expect.arrayContaining(['newsletter.campaign_create', 'newsletter.campaign_delete']),
    );
  });
});
