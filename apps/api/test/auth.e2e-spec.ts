import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type {
  AdminMember,
  AdminStats,
  ApiErrorResponse,
  Paginated,
  SessionUser,
} from '@strativu/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '#/app.module.js';
import { configureApp } from '#/app.setup.js';
import { PrismaService } from '#/prisma/prisma.service.js';

/**
 * Full account flow against the configured database (pnpm db:migrate first).
 * Only rows with the e2e email domain are touched, and they are cleaned up.
 * ADMIN_EMAILS=admin@e2e.strativu.test and MEMBERS_CREATE_LIMIT=12 come from vitest.config.ts.
 */
const DOMAIN = '@e2e.strativu.test';
const WEB_ORIGIN = 'http://localhost:3000';

describe('auth, account and admin (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const server = () => app.getHttpServer();
  const cleanup = () => prisma.member.deleteMany({ where: { email: { endsWith: DOMAIN } } });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
  });

  afterAll(async () => {
    if (prisma) await cleanup();
    await app?.close();
  });

  const signupBody = (email: string, password = 'correct horse battery') => ({
    name: 'Rəşad Hüseynov',
    email,
    segment: 'founder',
    interests: ['startups'],
    language: 'en',
    consent: true,
    password,
    utmSource: 'linkedin',
  });

  it('signs up, stays signed in, rejects duplicates, logs out and back in', async () => {
    const agent = request.agent(server());

    const created = await agent.post('/api/v1/auth/signup').send(signupBody(`Member${DOMAIN}`));
    expect(created.status).toBe(201);
    const user = created.body as SessionUser;
    expect(user).toMatchObject({ email: `member${DOMAIN}`, role: 'member' });
    expect(user).not.toHaveProperty('passwordHash');

    const cookie = String(created.headers['set-cookie']);
    expect(cookie).toMatch(/strativu_session=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);

    // Stored hashed, never in plain text; the session token is stored hashed too.
    const row = await prisma.member.findUniqueOrThrow({ where: { email: `member${DOMAIN}` } });
    expect(row.passwordHash).toMatch(/^\$argon2id\$/);
    const token = /strativu_session=([^;]+)/.exec(cookie)![1]!;
    expect(await prisma.session.count({ where: { tokenHash: token } })).toBe(0);
    expect(await prisma.session.count({ where: { memberId: row.id } })).toBe(1);

    await agent.get('/api/v1/auth/me').expect(200);

    const dup = await request(server())
      .post('/api/v1/auth/signup')
      .send(signupBody(`MEMBER${DOMAIN}`));
    expect(dup.status).toBe(409);
    expect((dup.body as ApiErrorResponse).error.code).toBe('MEMBER_EMAIL_EXISTS');

    await agent.post('/api/v1/auth/logout').expect(204);
    await agent.get('/api/v1/auth/me').expect(401);

    const wrong = await agent
      .post('/api/v1/auth/login')
      .send({ email: `member${DOMAIN}`, password: 'nope' });
    expect(wrong.status).toBe(401);
    expect((wrong.body as ApiErrorResponse).error.code).toBe('INVALID_CREDENTIALS');

    const unknown = await agent
      .post('/api/v1/auth/login')
      .send({ email: `nobody${DOMAIN}`, password: 'nope' });
    expect((unknown.body as ApiErrorResponse).error.code).toBe('INVALID_CREDENTIALS');

    await agent
      .post('/api/v1/auth/login')
      .send({ email: `MEMBER${DOMAIN}`, password: 'correct horse battery' })
      .expect(200);
    await agent.get('/api/v1/auth/me').expect(200);
  });

  it('lets members edit their profile and change their password', async () => {
    const agent = request.agent(server());
    const other = request.agent(server());
    await agent
      .post('/api/v1/auth/signup')
      .send(signupBody(`profile${DOMAIN}`))
      .expect(201);
    await other
      .post('/api/v1/auth/login')
      .send({ email: `profile${DOMAIN}`, password: 'correct horse battery' })
      .expect(200);

    const updated = await agent
      .patch('/api/v1/account')
      .send({ name: 'Rəşad H.', segment: 'mentor', interests: ['ai', 'design'], language: 'az' })
      .expect(200);
    expect(updated.body as SessionUser).toMatchObject({ name: 'Rəşad H.', segment: 'mentor' });

    const badCurrent = await agent
      .post('/api/v1/account/password')
      .send({ currentPassword: 'wrong', newPassword: 'a brand new password' });
    expect(badCurrent.status).toBe(401);

    const tooShort = await agent
      .post('/api/v1/account/password')
      .send({ currentPassword: 'correct horse battery', newPassword: 'short' });
    expect(tooShort.status).toBe(400);

    await agent
      .post('/api/v1/account/password')
      .send({ currentPassword: 'correct horse battery', newPassword: 'a brand new password' })
      .expect(204);

    // This browser stays signed in; the other session was revoked.
    await agent.get('/api/v1/auth/me').expect(200);
    await other.get('/api/v1/auth/me').expect(401);
    await request(server())
      .post('/api/v1/auth/login')
      .send({ email: `profile${DOMAIN}`, password: 'a brand new password' })
      .expect(200);
  });

  it('protects the admin API and lets admins manage members', async () => {
    const member = request.agent(server());
    await member
      .post('/api/v1/auth/signup')
      .send(signupBody(`plain${DOMAIN}`))
      .expect(201);
    await member.get('/api/v1/admin/stats').expect(403);
    await request(server()).get('/api/v1/admin/stats').expect(401);

    // ADMIN_EMAILS makes this account an admin at sign-up.
    const admin = request.agent(server());
    const signed = await admin
      .post('/api/v1/auth/signup')
      .send(signupBody(`admin${DOMAIN}`))
      .expect(201);
    expect((signed.body as SessionUser).role).toBe('admin');

    const stats = (await admin.get('/api/v1/admin/stats').expect(200)).body as AdminStats;
    expect(stats.totalMembers).toBeGreaterThanOrEqual(2);
    expect(stats.bySegment.founder).toBeGreaterThanOrEqual(2);

    const list = (await admin.get('/api/v1/admin/members').query({ q: 'plain@e2e' }).expect(200))
      .body as Paginated<AdminMember>;
    expect(list.total).toBe(1);
    const target = list.items[0]!;
    expect(target).toMatchObject({ email: `plain${DOMAIN}`, utmSource: 'linkedin' });
    expect(target).not.toHaveProperty('passwordHash');

    const badFilter = await admin.get('/api/v1/admin/members').query({ segment: 'astronaut' });
    expect(badFilter.status).toBe(400);

    const patched = await admin
      .patch(`/api/v1/admin/members/${target.id}`)
      .send({ journeyStage: 'contributor' })
      .expect(200);
    expect((patched.body as AdminMember).journeyStage).toBe('contributor');

    const csv = await admin.get('/api/v1/admin/members/export.csv').query({ q: DOMAIN });
    expect(csv.status).toBe(200);
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text).toContain(`plain${DOMAIN}`);
    expect(csv.text).not.toContain('argon2');

    // Last-admin protection: the only e2e admin cannot demote themselves if they are the
    // only admin in the database.
    const admins = await prisma.member.count({ where: { role: 'admin' } });
    const self = (await admin.get('/api/v1/auth/me').expect(200)).body as SessionUser;
    const demote = await admin.patch(`/api/v1/admin/members/${self.id}`).send({ role: 'member' });
    expect(demote.status).toBe(admins === 1 ? 409 : 200);

    await admin.delete(`/api/v1/admin/members/${target.id}`).expect(204);
    await admin.get(`/api/v1/admin/members/${target.id}`).expect(404);
    await member.get('/api/v1/auth/me').expect(401); // their session went with them
  });

  it('rejects state-changing requests from foreign origins (CSRF)', async () => {
    const foreign = await request(server())
      .post('/api/v1/auth/login')
      .set('Origin', 'https://evil.example')
      .send({ email: `member${DOMAIN}`, password: 'correct horse battery' });
    expect(foreign.status).toBe(403);
    expect((foreign.body as ApiErrorResponse).error.code).toBe('FORBIDDEN');

    await request(server())
      .post('/api/v1/auth/login')
      .set('Origin', WEB_ORIGIN)
      .send({ email: `member${DOMAIN}`, password: 'correct horse battery' })
      .expect(200);
  });

  it('deletes an account only with the right password', async () => {
    const agent = request.agent(server());
    await agent
      .post('/api/v1/auth/signup')
      .send(signupBody(`leaving${DOMAIN}`))
      .expect(201);
    await agent.delete('/api/v1/account').send({ password: 'wrong' }).expect(401);
    await agent.delete('/api/v1/account').send({ password: 'correct horse battery' }).expect(204);
    await agent.get('/api/v1/auth/me').expect(401);
    expect(await prisma.member.count({ where: { email: `leaving${DOMAIN}` } })).toBe(0);
  });

  it('rate-limits repeated login attempts', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 14; i++) {
      const res = await request(server())
        .post('/api/v1/auth/login')
        .send({ email: `bruteforce${DOMAIN}`, password: `guess-${i}` });
      statuses.push(res.status);
    }
    expect(statuses).toContain(429);
    expect(statuses.filter((s) => s === 401).length).toBeLessThanOrEqual(12);
  });
});
