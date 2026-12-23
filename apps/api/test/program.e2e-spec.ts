import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type {
  EventCategory,
  MentorPage,
  ProgramOverview,
  SessionUser,
  SiteSettings,
  AdminProgramOverview,
  MentorBookingList,
  SessionFeedbackList,
  AdminEvent,
  ApiErrorResponse,
  ApplicationList,
} from '@strativu/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '#/app.module.js';
import { configureApp } from '#/app.setup.js';
import { PrismaService } from '#/prisma/prisma.service.js';

const DOMAIN = '@e2e-program.strativu.test';
const ADMIN = 'admin@e2e.strativu.test';
const PASSWORD = 'correct horse battery';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

describe('settings, event types, mentorship programme (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const server = () => app.getHttpServer();
  type Agent = ReturnType<typeof request.agent>;
  const agents: Record<string, Agent> = {};
  const ids: Record<string, string> = {};

  const signup = async (key: string, name: string, admin = false) => {
    const agent = request.agent(server());
    const email = admin ? ADMIN : `${key}${DOMAIN}`;
    const res = await agent.post('/api/v1/auth/signup').set('User-Agent', UA).send({
      name,
      email,
      segment: 'developer',
      interests: [],
      language: 'az',
      consent: true,
      password: PASSWORD,
    });
    if (res.status === 409)
      await agent.post('/api/v1/auth/login').send({ email, password: PASSWORD }).expect(200);
    else expect(res.status).toBe(201);
    const me = await agent.get('/api/v1/auth/me').expect(200);
    agents[key] = agent;
    ids[key] = (me.body as SessionUser).id;
    return agent;
  };

  const cleanup = async () => {
    await prisma.event.deleteMany({ where: { title: { startsWith: '[e2e-p]' } } });
    await prisma.eventCategory.deleteMany({ where: { slug: { startsWith: 'e2e' } } });
    await prisma.siteSetting.deleteMany({});
    await prisma.member.deleteMany({ where: { email: { endsWith: DOMAIN } } });
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    await signup('admin', 'E2E Admin', true);
    await signup('mentor', 'Kamran Mentor');
    await signup('mentee', 'Nigar Mentee');
  });

  afterAll(async () => {
    if (prisma) await cleanup();
    await app?.close();
  });

  it('settings have defaults, only admins change them, and invalid values are refused', async () => {
    const res = await request(server()).get('/api/v1/settings').expect(200);
    const settings = res.body as SiteSettings;
    expect(settings.mentorship.status).toBe('open');
    expect(settings.mentorship.pricing).toBe('free');
    expect(settings.seasonal.theme).toBe('none');

    await agents.mentee
      .put('/api/v1/admin/settings/seasonal')
      .send({ theme: 'new_year' })
      .expect(403);
    await agents.admin.put('/api/v1/admin/settings/nope').send({}).expect(404);
    await agents.admin.put('/api/v1/admin/settings/seasonal').send({ theme: 'summer' }).expect(400);
    const saved = await agents.admin
      .put('/api/v1/admin/settings/seasonal')
      .send({ theme: 'new_year', snow: false })
      .expect(200);
    expect(saved.body).toEqual({ theme: 'new_year', snow: false });
    await agents.admin
      .put('/api/v1/admin/settings/announcement')
      .send({
        enabled: true,
        textAz: 'Mentorluq proqramı başladı',
        textEn: 'Mentorship is live',
        href: '/mentorship',
      })
      .expect(200);
    const after = (await request(server()).get('/api/v1/settings').expect(200))
      .body as SiteSettings;
    expect(after.seasonal.theme).toBe('new_year');
    expect(after.announcement.enabled).toBe(true);
  });

  it('admins manage event types; events must use an active one and show its name', async () => {
    const created = await agents.admin
      .post('/api/v1/admin/event-categories')
      .send({ slug: 'e2e-demo-day', nameAz: 'Demo günü', nameEn: 'Demo day' })
      .expect(201);
    const category = created.body as EventCategory;
    await agents.admin
      .post('/api/v1/admin/event-categories')
      .send({ slug: 'e2e-demo-day', nameAz: 'Təkrar', nameEn: 'Duplicate' })
      .expect(409);
    const active = (await request(server()).get('/api/v1/event-categories').expect(200))
      .body as EventCategory[];
    expect(active.some((c) => c.slug === 'meetup')).toBe(true);
    expect(active.some((c) => c.slug === 'e2e-demo-day')).toBe(true);

    const start = new Date(Date.now() + 5 * 86_400_000);
    const body = {
      title: '[e2e-p] Demo day',
      type: 'e2e-demo-day',
      startsAt: start.toISOString(),
      endsAt: new Date(start.getTime() + 3_600_000).toISOString(),
      status: 'published',
    };
    await agents.admin
      .post('/api/v1/admin/events')
      .send({ ...body, type: 'unknown' })
      .expect(400);
    const event = (await agents.admin.post('/api/v1/admin/events').send(body).expect(201))
      .body as AdminEvent;
    expect(event.typeName).toEqual({ az: 'Demo günü', en: 'Demo day' });

    const inUse = await agents.admin
      .delete(`/api/v1/admin/event-categories/${category.id}`)
      .expect(409);
    expect((inUse.body as ApiErrorResponse).error.code).toBe('CATEGORY_IN_USE');
    await agents.admin
      .patch(`/api/v1/admin/event-categories/${category.id}`)
      .send({ active: false })
      .expect(200);
    await agents.admin
      .post('/api/v1/admin/events')
      .send({ ...body, title: '[e2e-p] Two' })
      .expect(400);
  });

  it('runs the programme: apply with Calendly, approve, public page, booking, feedback, admin stats', async () => {
    await agents.mentor
      .post('/api/v1/mentors/apply')
      .send({
        expertise: ['Product', 'Career'],
        topics: 'Product discovery, first PM job, career switches into product.',
        yearsExperience: 8,
        calendlyUrl: 'https://example.com/not-calendly',
      })
      .expect(400);
    await agents.mentor
      .post('/api/v1/mentors/apply')
      .send({
        expertise: ['Product', 'Career'],
        topics: 'Product discovery, first PM job, career switches into product.',
        yearsExperience: 8,
        calendlyUrl: 'https://calendly.com/kamran-demo/30min',
        bio: 'Eight years in product.',
        achievements: ['Launched two fintech apps'],
        offerings: [{ title: 'Career chat', description: 'Open questions', minutes: 30 }],
      })
      .expect(201);
    const me = (await agents.mentor.get('/api/v1/auth/me').expect(200)).body as SessionUser;
    const own = await prisma.member.findUniqueOrThrow({ where: { id: me.id } });
    const handle = own.handle!;

    await request(server()).get(`/api/v1/mentorship/mentors/${handle}`).expect(404);
    await agents.admin
      .patch(`/api/v1/admin/mentors/${me.id}`)
      .send({ status: 'approved' })
      .expect(200);
    await agents.admin.patch(`/api/v1/admin/mentors/${me.id}`).send({ featured: true }).expect(200);

    const page = (await request(server()).get(`/api/v1/mentorship/mentors/${handle}`).expect(200))
      .body as MentorPage;
    expect(page.mentor.calendlyUrl).toBe('https://calendly.com/kamran-demo/30min');
    expect(page.mentor.offerings[0]?.title).toBe('Career chat');
    expect(page.mentor.featured).toBe(true);

    const overview = (await request(server()).get('/api/v1/mentorship').expect(200))
      .body as ProgramOverview;
    expect(overview.mentors.some((m) => m.handle === handle)).toBe(true);

    const booking = {
      mentorHandle: handle,
      topic: 'Switching from QA to product',
      inviteeUri: 'https://api.calendly.com/scheduled_events/abc/invitees/def',
      source: 'LinkedIn',
    };
    await agents.mentee.post('/api/v1/mentorship/bookings').send(booking).expect(201);
    await agents.mentee.post('/api/v1/mentorship/bookings').send(booking).expect(201); // duplicate ignored
    await request(server())
      .post('/api/v1/mentorship/feedback')
      .send({
        mentorHandle: handle,
        rating: 5,
        recommend: true,
        comment: 'Very useful',
        name: 'Guest',
      })
      .expect(201);
    await request(server())
      .post('/api/v1/mentorship/feedback')
      .send({ mentorHandle: handle, rating: 9 })
      .expect(400);

    const stats = (await agents.admin.get('/api/v1/admin/mentorship/overview').expect(200))
      .body as AdminProgramOverview;
    expect(stats.bookingsTotal).toBeGreaterThanOrEqual(1);
    expect(stats.bySource.find((s) => s.label === 'linkedin')?.count).toBe(1);
    const bookings = (
      await agents.admin.get(`/api/v1/admin/mentorship/bookings?mentor=${handle}`).expect(200)
    ).body as MentorBookingList;
    expect(bookings.total).toBe(1);
    expect(bookings.items[0]?.member?.name).toBe('Nigar Mentee');
    const fb = (
      await agents.admin.get(`/api/v1/admin/mentorship/feedback?mentor=${handle}`).expect(200)
    ).body as SessionFeedbackList;
    expect(fb.items[0]?.rating).toBe(5);
    const refreshed = (
      await request(server()).get(`/api/v1/mentorship/mentors/${handle}`).expect(200)
    ).body as MentorPage;
    expect(refreshed.mentor.bookings).toBe(1);
    expect(refreshed.mentor.sessionRating).toBe(5);

    await agents.admin
      .put('/api/v1/admin/settings/mentorship')
      .send({ status: 'paused' })
      .expect(200);
    const closed = await agents.mentee
      .post('/api/v1/mentorship/bookings')
      .send({ ...booking, inviteeUri: null })
      .expect(409);
    expect((closed.body as ApiErrorResponse).error.code).toBe('PROGRAM_CLOSED');
  });

  it('an admin adds and edits a mentor who has no account', async () => {
    const email = 'added-mentor@e2e.strativu.test';
    await app.get(PrismaService).member.deleteMany({ where: { email } });
    const body = {
      name: 'Əlavə Mentor',
      email,
      headline: 'Head of Risk',
      expertise: ['Risk'],
      topics: 'Risk management careers and audits.',
      yearsExperience: 9,
      calendlyUrl: 'https://calendly.com/added/30min',
      consent: true,
    };
    await agents.mentor.post('/api/v1/admin/mentors').send(body).expect(403);
    await agents.admin
      .post('/api/v1/admin/mentors')
      .send({ ...body, consent: false })
      .expect(400);
    const created = (await agents.admin.post('/api/v1/admin/mentors').send(body).expect(201)).body;
    expect(created).toMatchObject({ name: 'Əlavə Mentor', hasAccount: false });
    expect(created).not.toHaveProperty('passwordHash');
    await agents.admin.post('/api/v1/admin/mentors').send(body).expect(409);
    await request(server()).get(`/api/v1/mentorship/mentors/${created.handle}`).expect(200);

    const { name: _n, email: _e, consent: _c, ...edit } = body;
    const updated = (
      await agents.admin
        .put(`/api/v1/admin/mentors/${created.memberId}`)
        .send({ ...edit, headline: 'CRO', status: 'paused' })
        .expect(200)
    ).body;
    expect(updated).toMatchObject({ headline: 'CRO', mentor: { status: 'paused' } });
    await request(server()).get(`/api/v1/mentorship/mentors/${created.handle}`).expect(404);
    await app.get(PrismaService).member.deleteMany({ where: { email } });
  });

  it('imports mentorship applications once, updates and deletes them', async () => {
    await prisma.mentorshipApplication.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    const rows = [1, 2].map((n) => ({
      submittedAt: `2026-12-21T1${n}:00:00.000Z`,
      name: `Applicant ${n}`,
      email: `Applicant${n}${DOMAIN}`,
      phone: '050',
      linkedin: '',
      answers: [{ q: 'Sual', a: 'Cavab' }],
    }));
    const url = '/api/v1/admin/mentorship/applications';
    await request(server()).get(url).expect(401);
    const admin = agents.admin!;
    const first = await admin.post(`${url}/import`).send({ rows }).expect(200);
    expect(first.body).toEqual({ created: 2, skipped: 0 });
    const list = await admin.get(url).expect(200);
    const mine = (list.body as ApplicationList).items.find((i) => i.name === 'Applicant 1')!;
    expect(mine).toMatchObject({ stage: 'new', answers: [{ q: 'Sual', a: 'Cavab' }] });
    await admin.patch(`${url}/${mine.id}`).send({ stage: 'accepted', note: 'ok' }).expect(200);
    const again = await admin.post(`${url}/import`).send({ rows }).expect(200);
    expect(again.body).toEqual({ created: 0, skipped: 2 });
    const accepted = await admin.get(`${url}?stage=accepted`).expect(200);
    expect((accepted.body as ApplicationList).items.map((i) => i.note)).toContain('ok');
    await admin.delete(`${url}/${mine.id}`).expect(204);
    await admin.delete(`${url}/${mine.id}`).expect(404);
    await prisma.mentorshipApplication.deleteMany({ where: { email: { endsWith: DOMAIN } } });
  });
});
