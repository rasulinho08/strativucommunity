import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { AdminSpotlightItem, MediaAsset, SiteSettings, SpotlightItem } from '@strativu/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '#/app.module.js';
import { configureApp } from '#/app.setup.js';
import { PrismaService } from '#/prisma/prisma.service.js';

const ADMIN = 'admin@e2e.strativu.test';
const USER = 'user@e2e-spotlight.strativu.test';
const PASSWORD = 'correct horse battery';
// 1×1 transparent PNG
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

describe('spotlight and media (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const server = () => app.getHttpServer();
  type Agent = ReturnType<typeof request.agent>;
  let admin: Agent;
  let user: Agent;

  const join = async (email: string) => {
    const agent = request.agent(server());
    const res = await agent.post('/api/v1/auth/signup').send({
      name: 'Spot Light',
      email,
      segment: 'developer',
      interests: [],
      language: 'az',
      consent: true,
      password: PASSWORD,
    });
    if (res.status === 409)
      await agent.post('/api/v1/auth/login').send({ email, password: PASSWORD }).expect(200);
    return agent;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.spotlightItem.deleteMany({});
    await prisma.media.deleteMany({});
    admin = await join(ADMIN);
    user = await join(USER);
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.spotlightItem.deleteMany({});
      await prisma.media.deleteMany({});
      await prisma.member.deleteMany({ where: { email: USER } });
    }
    await app?.close();
  });

  it('uploads a checked image, serves it, and shows only live posters', async () => {
    await user.post('/api/v1/admin/media').set('Content-Type', 'image/png').send(PNG).expect(403);
    await admin
      .post('/api/v1/admin/media')
      .set('Content-Type', 'image/png')
      .send(Buffer.from('not really an image file'))
      .expect(415);

    const up = await admin
      .post('/api/v1/admin/media')
      .set('Content-Type', 'image/png')
      .send(PNG)
      .expect(201);
    const asset = up.body as MediaAsset;
    expect(asset.mime).toBe('image/png');
    const img = await request(server()).get(asset.url).expect(200);
    expect(img.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(img.body as Buffer, PNG)).toBe(0);

    const base = { titleAz: 'Hackathon başladı', titleEn: 'Hackathon is on', href: '/events' };
    const live = (
      await admin
        .post('/api/v1/admin/spotlight')
        .send({ ...base, mediaId: asset.id, tone: 'violet' })
        .expect(201)
    ).body as AdminSpotlightItem;
    expect(live.image).toBe(asset.url);
    expect(live.live).toBe(true);

    await admin
      .post('/api/v1/admin/spotlight')
      .send({
        ...base,
        titleEn: 'Later',
        startsAt: new Date(Date.now() + 86_400_000).toISOString(),
      })
      .expect(201);
    await admin
      .post('/api/v1/admin/spotlight')
      .send({ ...base, titleEn: 'Off', active: false })
      .expect(201);
    await admin.post('/api/v1/admin/spotlight').send({ titleAz: 'x' }).expect(400);

    const pub = (await request(server()).get('/api/v1/spotlight').expect(200))
      .body as SpotlightItem[];
    expect(pub.map((i) => i.title.en)).toEqual(['Hackathon is on']);
    expect(pub[0]).not.toHaveProperty('active');

    await admin.delete(`/api/v1/admin/spotlight/${live.id}`).expect(204);
    await request(server()).get(asset.url).expect(404);
  });

  it('socials settings have one default entry per channel', async () => {
    const settings = (await request(server()).get('/api/v1/settings').expect(200))
      .body as SiteSettings;
    expect(settings.socials.channels.map((c) => c.key)).toEqual([
      'whatsapp',
      'linkedin',
      'instagram',
      'x',
    ]);
    expect(settings.team.members.length).toBeGreaterThan(0);
    await admin
      .put('/api/v1/admin/settings/socials')
      .send({
        enabled: true,
        channels: [{ key: 'linkedin', count: '1.2k', noteAz: 'Peşəkar', noteEn: 'Pro' }],
      })
      .expect(200);
  });
});
