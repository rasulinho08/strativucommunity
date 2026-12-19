import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type {
  AdminEvent,
  ApiErrorResponse,
  CommunityOverview,
  EventDetail,
  EventRegistrationItem,
  LeaderboardEntry,
  MemberCardList,
  MemberDashboard,
  MemberProfile,
  MentorCardList,
  MentorshipRequest,
  OwnPublicProfile,
  SessionUser,
} from '@strativu/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '#/app.module.js';
import { configureApp } from '#/app.setup.js';
import { PrismaService } from '#/prisma/prisma.service.js';

const DOMAIN = '@e2e-community.strativu.test';
const ADMIN = 'admin@e2e.strativu.test';
const PASSWORD = 'correct horse battery';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

describe('profiles, mentors, events, feedback, points (e2e)', () => {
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
    await prisma.event.deleteMany({ where: { title: { startsWith: '[e2e]' } } });
    await prisma.blogPost.deleteMany({ where: { title: { startsWith: '[e2e]' } } });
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
    await signup('mentor', 'Nihad Mentor');
    await signup('mentee', 'Aysel Mentee');
    await signup('other', 'Orxan Other');
  });

  afterAll(async () => {
    if (prisma) {
      await cleanup();
      await prisma.member.deleteMany({ where: { email: ADMIN } });
    }
    await app?.close();
  });

  it('gives new members a handle and sign-up points, and lets them edit their public profile', async () => {
    const own = await agents.mentee!.get('/api/v1/account/profile').expect(200);
    const profile = own.body as OwnPublicProfile;
    expect(profile.handle).toMatch(/^aysel-mentee/);
    expect(profile.completeness).toBe(20);
    const row = await prisma.member.findUniqueOrThrow({ where: { id: ids.mentee } });
    expect(row.points).toBe(10);

    const handle = `aysel-${Date.now().toString(36)}`;
    const updated = await agents
      .mentee!.patch('/api/v1/account/profile')
      .send({
        handle,
        headline: 'Cybersecurity student at ADA',
        bio: 'I study cybersecurity and build small security tools. Looking for a mentor in AppSec.',
        location: 'Bakı',
        skills: ['security', 'python', 'linux'],
        links: { github: 'https://github.com/aysel', linkedin: '' },
        visibility: 'public',
      })
      .expect(200);
    expect((updated.body as OwnPublicProfile).completeness).toBe(100);
    expect((await prisma.member.findUniqueOrThrow({ where: { id: ids.mentee } })).points).toBe(30);
    ids.menteeHandle = handle;

    const otherHandle = (await agents.other!.get('/api/v1/account/profile')).body.handle as string;
    const clash = await agents.other!.patch('/api/v1/account/profile').send({ handle });
    expect((clash.body as ApiErrorResponse).error.code).toBe('HANDLE_TAKEN');
    await agents
      .other!.patch('/api/v1/account/profile')
      .send({ handle: otherHandle, visibility: 'private' })
      .expect(200);
    ids.otherHandle = otherHandle;
  });

  it('shows profiles according to visibility', async () => {
    const anon = await request(server()).get(`/api/v1/members/${ids.menteeHandle}`).expect(200);
    expect((anon.body as MemberProfile).links.github).toBe('https://github.com/aysel');
    await request(server()).get(`/api/v1/members/${ids.otherHandle}`).expect(404);
    await agents.mentor!.get(`/api/v1/members/${ids.otherHandle}`).expect(404);
    await agents.other!.get(`/api/v1/members/${ids.otherHandle}`).expect(200);

    const mentorHandle = (await agents.mentor!.get('/api/v1/account/profile')).body
      .handle as string;
    ids.mentorHandle = mentorHandle;
    await request(server()).get(`/api/v1/members/${mentorHandle}`).expect(404); // "members" visibility by default
    await agents.mentee!.get(`/api/v1/members/${mentorHandle}`).expect(200);

    const directory = await request(server()).get('/api/v1/members?q=Aysel').expect(200);
    expect((directory.body as MemberCardList).items.map((m) => m.handle)).toContain(
      ids.menteeHandle,
    );
  });

  it('runs a full mentorship: apply, approve, request, accept, complete, feedback both ways', async () => {
    await agents
      .mentor!.post('/api/v1/mentors/apply')
      .send({
        expertise: ['AppSec', 'Career'],
        topics: 'Application security, getting a first job in security, CTF preparation.',
        yearsExperience: 6,
        company: 'Strativu',
        role: 'Security engineer',
        monthlyCapacity: 3,
      })
      .expect(201);
    const dup = await agents
      .mentor!.post('/api/v1/mentors/apply')
      .send({ expertise: ['x'], topics: 'x'.repeat(30), yearsExperience: 1 });
    expect((dup.body as ApiErrorResponse).error.code).toBe('MENTOR_APPLICATION_EXISTS');

    const unavailable = await agents
      .mentee!.post('/api/v1/mentorship/requests')
      .send({
        mentorId: ids.mentor,
        topic: 'AppSec',
        message: 'Could you help me plan my first steps in application security?',
      });
    expect((unavailable.body as ApiErrorResponse).error.code).toBe('MENTOR_UNAVAILABLE');

    const pending = await agents.admin!.get('/api/v1/admin/mentors?status=pending').expect(200);
    expect((pending.body as MentorCardList).items.some((m) => m.id === ids.mentor)).toBe(true);
    await agents
      .admin!.patch(`/api/v1/admin/mentors/${ids.mentor}`)
      .send({ status: 'approved' })
      .expect(200);
    await agents.mentee!.get('/api/v1/admin/mentors').expect(403);

    const list = await agents.mentee!.get('/api/v1/mentors?expertise=appsec').expect(200);
    expect((list.body as MentorCardList).items[0]).toMatchObject({
      id: ids.mentor,
      mentor: { acceptingRequests: true, expertise: ['AppSec', 'Career'] },
    });

    const created = await agents
      .mentee!.post('/api/v1/mentorship/requests')
      .send({
        mentorId: ids.mentor,
        topic: 'AppSec start',
        message: 'Could you help me plan my first steps in application security?',
      })
      .expect(201);
    const req = created.body as MentorshipRequest;
    await agents
      .mentee!.post(`/api/v1/mentorship/requests/${req.id}/action`)
      .send({ action: 'accept' })
      .expect(409);
    await agents
      .other!.post(`/api/v1/mentorship/requests/${req.id}/action`)
      .send({ action: 'accept' })
      .expect(404);
    await agents
      .mentor!.post(`/api/v1/mentorship/requests/${req.id}/action`)
      .send({ action: 'accept', note: 'Saturday 11:00 on Meet' })
      .expect(201);

    const early = await agents
      .mentee!.post('/api/v1/feedback')
      .send({ kind: 'mentor', targetId: req.id, rating: 5 });
    expect((early.body as ApiErrorResponse).error.code).toBe('FEEDBACK_NOT_ALLOWED');

    const done = await agents
      .mentee!.post(`/api/v1/mentorship/requests/${req.id}/action`)
      .send({ action: 'complete' })
      .expect(201);
    expect((done.body as MentorshipRequest).status).toBe('completed');

    await agents
      .mentee!.post('/api/v1/feedback')
      .send({ kind: 'mentor', targetId: req.id, rating: 5, comment: 'Very clear plan.' })
      .expect(201);
    await agents
      .mentor!.post('/api/v1/feedback')
      .send({ kind: 'mentee', targetId: req.id, rating: 4 })
      .expect(201);
    const again = await agents
      .mentee!.post('/api/v1/feedback')
      .send({ kind: 'mentor', targetId: req.id, rating: 1 });
    expect((again.body as ApiErrorResponse).error.code).toBe('FEEDBACK_EXISTS');
    const asMentor = await agents
      .mentee!.post('/api/v1/feedback')
      .send({ kind: 'mentee', targetId: req.id, rating: 1 });
    expect((asMentor.body as ApiErrorResponse).error.code).toBe('FEEDBACK_NOT_ALLOWED');

    const profile = await agents.mentee!.get(`/api/v1/members/${ids.mentorHandle}`).expect(200);
    expect((profile.body as MemberProfile).mentor).toMatchObject({
      sessionsCompleted: 1,
      rating: 5,
      reviews: 1,
    });
    expect((profile.body as MemberProfile).badges).toContain('mentor');
    const mentorRow = await prisma.member.findUniqueOrThrow({ where: { id: ids.mentor } });
    expect(mentorRow.points).toBe(10 + 40 + 10); // signup + session given + feedback given
  });

  it('runs an event: create, register, waitlist, promote, check in, feedback, calendar', async () => {
    const startsAt = new Date(Date.now() + 2 * 86_400_000).toISOString();
    const endsAt = new Date(Date.now() + 2 * 86_400_000 + 7_200_000).toISOString();
    const created = await agents
      .admin!.post('/api/v1/admin/events')
      .send({
        title: '[e2e] AppSec meetup',
        summary: 'Talks and Q&A',
        startsAt,
        endsAt,
        capacity: 1,
        location: 'Bakı',
        format: 'hybrid',
        onlineUrl: 'https://meet.example.com/abc',
        status: 'published',
      })
      .expect(201);
    const event = created.body as AdminEvent;
    expect(event.slug).toMatch(/^e2e-appsec-meetup/);

    const anon = await request(server()).get(`/api/v1/events/${event.slug}`).expect(200);
    expect((anon.body as EventDetail).onlineUrl).toBeNull();

    const first = await agents
      .mentee!.post(`/api/v1/events/${event.slug}/registration`)
      .expect(200);
    expect((first.body as EventDetail).myRegistration?.status).toBe('registered');
    expect((first.body as EventDetail).onlineUrl).toBe('https://meet.example.com/abc');
    const second = await agents
      .other!.post(`/api/v1/events/${event.slug}/registration`)
      .expect(200);
    expect((second.body as EventDetail).myRegistration?.status).toBe('waitlisted');

    await agents.mentee!.delete(`/api/v1/events/${event.slug}/registration`).expect(200);
    const promoted = await agents.other!.get(`/api/v1/events/${event.slug}`).expect(200);
    expect((promoted.body as EventDetail).myRegistration?.status).toBe('registered');

    const regs = await agents
      .admin!.get(`/api/v1/admin/events/${event.id}/registrations`)
      .expect(200);
    const otherReg = (regs.body as EventRegistrationItem[]).find((r) => r.member.id === ids.other)!;
    await agents
      .admin!.patch(`/api/v1/admin/events/${event.id}/registrations/${otherReg.id}`)
      .send({ status: 'attended' })
      .expect(200);
    const csv = await agents
      .admin!.get(`/api/v1/admin/events/${event.id}/registrations.csv`)
      .expect(200);
    expect(csv.text).toContain(`other${DOMAIN}`);

    await agents
      .other!.post('/api/v1/feedback')
      .send({ kind: 'event', targetId: event.id, rating: 4, comment: 'Good talks' })
      .expect(201);
    const denied = await agents
      .mentee!.post('/api/v1/feedback')
      .send({ kind: 'event', targetId: event.id, rating: 5 });
    expect((denied.body as ApiErrorResponse).error.code).toBe('FEEDBACK_NOT_ALLOWED');
    const rated = await request(server()).get(`/api/v1/events/${event.slug}`).expect(200);
    expect(rated.body as EventDetail).toMatchObject({ rating: 4, reviews: 1 });

    const ics = await request(server())
      .get(`/api/v1/events/${event.slug}/calendar.ics`)
      .expect(200);
    expect(ics.text).toContain('BEGIN:VEVENT');
    expect(ics.text).toContain('SUMMARY:[e2e] AppSec meetup');

    await agents
      .admin!.patch(`/api/v1/admin/events/${event.id}`)
      .send({ registrationOpen: false })
      .expect(200);
    const closed = await agents.mentor!.post(`/api/v1/events/${event.slug}/registration`);
    expect((closed.body as ApiErrorResponse).error.code).toBe('EVENT_CLOSED');

    const otherRow = await prisma.member.findUniqueOrThrow({ where: { id: ids.other } });
    expect(otherRow.points).toBe(10 + 5 + 30 + 10); // signup + registered + attended + feedback
  });

  it('lets members submit posts that earn points when published, and records UI events', async () => {
    const sent = await agents
      .mentee!.post('/api/v1/blog/submissions')
      .send({
        title: '[e2e] My first CTF',
        language: 'az',
        content: `# CTF\n\n${'Bu mənim ilk CTF təcrübəm haqqında yazıdır. '.repeat(10)}`,
      })
      .expect(201);
    expect(sent.body.status).toBe('pending');
    await request(server()).get(`/api/v1/blog/posts/${sent.body.slug}`).expect(404);
    await agents
      .admin!.patch(`/api/v1/admin/blog/posts/${sent.body.id}`)
      .send({ status: 'published' })
      .expect(200);
    await request(server()).get(`/api/v1/blog/posts/${sent.body.slug}`).expect(200);
    const mine = await agents.mentee!.get('/api/v1/blog/submissions/mine').expect(200);
    expect(mine.body[0].status).toBe('published');

    await request(server())
      .post('/api/v1/analytics/event')
      .set('User-Agent', UA)
      .send({ name: 'share_click', path: '/az/blog/x', props: { target: 'linkedin' } })
      .expect(204);
    await request(server())
      .post('/api/v1/analytics/event')
      .set('User-Agent', UA)
      .send({ name: 'not_allowed', path: '/az' })
      .expect(400);
    expect(await prisma.trackEvent.count({ where: { name: 'share_click' } })).toBeGreaterThan(0);

    const dash = await agents.mentee!.get('/api/v1/account/dashboard').expect(200);
    const dashboard = dash.body as MemberDashboard;
    expect(dashboard.points).toBe(10 + 20 + 20 + 10 + 50 + 5); // signup, profile, mentorship, feedback, post, (cancelled event registration kept)
    expect(dashboard.badges).toEqual(
      expect.arrayContaining(['profile_complete', 'writer', 'mentee']),
    );
    expect(dashboard.mentorship.asMentee).toHaveLength(1);

    const board = await request(server()).get('/api/v1/leaderboard').expect(200);
    expect((board.body as LeaderboardEntry[]).some((e) => e.handle === ids.menteeHandle)).toBe(
      true,
    );
    expect((board.body as LeaderboardEntry[]).some((e) => e.handle === ids.otherHandle)).toBe(
      false,
    );

    const overview = await agents.admin!.get('/api/v1/admin/community/overview').expect(200);
    const data = overview.body as CommunityOverview;
    expect(data.mentorship.mentors).toBeGreaterThanOrEqual(1);
    expect(data.feedback.count30d).toBeGreaterThanOrEqual(3);
    expect(data.topTrackEvents.some((e) => e.key === 'share_click')).toBe(true);
  });
});
