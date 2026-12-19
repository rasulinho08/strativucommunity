import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActivityService } from '#/activity/activity.service.js';
import type { PointsService } from '#/gamification/points.service.js';
import { ApiException } from '#/common/api.exception.js';
import type { AppConfigService } from '#/config/app-config.service.js';
import type { MembersService } from '#/members/members.service.js';
import { memberRow } from '#/members/members.service.spec.js';
import type { PrismaService } from '#/prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import type { SessionsService } from './sessions.service.js';

describe('AuthService', () => {
  const members = { create: vi.fn(), findByEmail: vi.fn() };
  const sessions = { create: vi.fn(), revoke: vi.fn() };
  const prisma = { member: { update: vi.fn(), findMany: vi.fn().mockResolvedValue([]) } };
  const points = { award: vi.fn() };
  const activity = { recordAuth: vi.fn() };
  const passwords = new PasswordService();
  let adminEmails: string[];
  let service: AuthService;

  beforeEach(() => {
    vi.resetAllMocks();
    adminEmails = [];
    sessions.create.mockResolvedValue({ token: 't', expiresAt: new Date() });
    prisma.member.findMany.mockResolvedValue([]);
    prisma.member.update.mockImplementation(async ({ data }: { data: object }) => memberRow(data));
    service = new AuthService(
      members as unknown as MembersService,
      passwords,
      sessions as unknown as SessionsService,
      prisma as unknown as PrismaService,
      { get: () => adminEmails } as unknown as AppConfigService,
      activity as unknown as ActivityService,
      points as unknown as PointsService,
    );
  });

  const signup = {
    name: 'Rəşad',
    email: 'rashad@example.com',
    segment: 'founder' as const,
    interests: [],
    language: 'az' as const,
    consent: true as const,
    password: 'correct horse battery',
  };

  it('signup hashes the password with argon2id and never stores it in plain text', async () => {
    members.create.mockResolvedValue(memberRow());
    await service.signup(signup);

    const stored = members.create.mock.calls[0]![0] as Record<string, unknown>;
    expect(stored).not.toHaveProperty('password');
    expect(stored.passwordHash).toMatch(/^\$argon2id\$/);
    expect(await passwords.verify(stored.passwordHash as string, signup.password)).toBe(true);
    expect(stored.role).toBe('member');
  });

  it('signup gives a handle from the name and awards sign-up points', async () => {
    members.create.mockResolvedValue(memberRow({ handle: null, name: 'Rəşad Hüseynov' }));
    prisma.member.findMany.mockResolvedValue([{ handle: 'resad-huseynov' }]);
    const result = await service.signup(signup);
    expect(result.member.handle).toBe('resad-huseynov-2');
    expect(points.award).toHaveBeenCalledWith(result.member.id, 'signup');
  });

  it('signup gives the admin role to emails listed in ADMIN_EMAILS', async () => {
    adminEmails = ['rashad@example.com'];
    members.create.mockResolvedValue(memberRow());
    await service.signup(signup);
    expect((members.create.mock.calls[0]![0] as { role: string }).role).toBe('admin');
  });

  it('login with the right password updates lastLoginAt and creates a session', async () => {
    const passwordHash = await passwords.hash('s3cret-pass');
    members.findByEmail.mockResolvedValue(memberRow({ passwordHash }));
    prisma.member.update.mockResolvedValue(memberRow({ passwordHash }));

    await service.login({ email: 'leyla@example.com', password: 's3cret-pass' });

    const { data } = prisma.member.update.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(data.lastLoginAt).toBeInstanceOf(Date);
    expect(sessions.create).toHaveBeenCalledOnce();
  });

  it.each([
    ['a wrong password', async () => memberRow({ passwordHash: await passwords.hash('other') })],
    ['an unknown email', async () => null],
    ['an account without a password', async () => memberRow({ passwordHash: null })],
  ])('login fails with the same INVALID_CREDENTIALS error for %s', async (_case, row) => {
    members.findByEmail.mockResolvedValue(await row());
    const error = await service
      .login({ email: 'leyla@example.com', password: 'guess' })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).code).toBe('INVALID_CREDENTIALS');
    expect(sessions.create).not.toHaveBeenCalled();
  });
});
