import { HttpStatus } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiException } from '#/common/api.exception.js';
import { Prisma, type Member } from '#/generated/prisma/client.js';
import type { PrismaService } from '#/prisma/prisma.service.js';
import { MembersService, toAdminMember, toSessionUser, type NewMember } from './members.service.js';

const input: NewMember = {
  name: 'Leyla Əliyeva',
  email: 'leyla@example.com',
  segment: 'cybersecurity',
  interests: ['cybersecurity', 'ai', 'ai'],
  language: 'az',
  consent: true,
  utmSource: 'instagram',
  passwordHash: '$argon2id$fake',
  role: 'member',
};

export function memberRow(overrides: Partial<Member> = {}): Member {
  return {
    id: '3f6c1f7e-5a3b-4f0e-9b7a-2c1d0e9f8a7b',
    name: 'Leyla Əliyeva',
    email: 'leyla@example.com',
    segment: 'cybersecurity',
    interests: ['cybersecurity', 'ai'],
    language: 'az',
    consentAt: new Date('2026-11-25T10:00:00Z'),
    journeyStage: 'member',
    utmSource: 'instagram',
    utmMedium: null,
    utmCampaign: null,
    createdAt: new Date('2026-11-25T10:00:00Z'),
    updatedAt: new Date('2026-11-25T10:00:00Z'),
    passwordHash: '$argon2id$fake',
    role: 'member',
    lastLoginAt: null,
    handle: 'leyla-aliyeva',
    headline: '',
    bio: '',
    location: '',
    skills: null,
    links: null,
    visibility: 'members',
    points: 0,
    ...overrides,
  };
}

describe('MembersService.create', () => {
  const create = vi.fn();
  let service: MembersService;

  beforeEach(() => {
    create.mockReset();
    service = new MembersService({ member: { create } } as unknown as PrismaService);
  });

  it('stores consent time, deduplicated interests, password hash and role', async () => {
    create.mockResolvedValue(memberRow());
    await service.create(input);

    const { data } = create.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(data).toMatchObject({
      email: 'leyla@example.com',
      interests: ['cybersecurity', 'ai'],
      utmSource: 'instagram',
      utmMedium: null,
      passwordHash: '$argon2id$fake',
      role: 'member',
    });
    expect(data.consentAt).toBeInstanceOf(Date);
    expect(data).not.toHaveProperty('consent');
  });

  it('stores the email in lowercase even if the caller skipped normalisation', async () => {
    create.mockResolvedValue(memberRow());
    await service.create({ ...input, email: ' Leyla@Example.COM ' });
    const { data } = create.mock.calls[0]![0] as { data: { email: string } };
    expect(data.email).toBe('leyla@example.com');
  });

  it('maps a unique-constraint violation to 409 MEMBER_EMAIL_EXISTS', async () => {
    create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );
    const error = await service.create(input).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).getStatus()).toBe(HttpStatus.CONFLICT);
    expect((error as ApiException).code).toBe('MEMBER_EMAIL_EXISTS');
  });

  it('rethrows unexpected database errors', async () => {
    const boom = new Error('connection lost');
    create.mockRejectedValue(boom);
    await expect(service.create(input)).rejects.toBe(boom);
  });
});

describe('member mappers', () => {
  it('toSessionUser exposes only public fields', () => {
    const user = toSessionUser(memberRow());
    expect(user).toEqual({
      id: '3f6c1f7e-5a3b-4f0e-9b7a-2c1d0e9f8a7b',
      name: 'Leyla Əliyeva',
      email: 'leyla@example.com',
      segment: 'cybersecurity',
      interests: ['cybersecurity', 'ai'],
      language: 'az',
      journeyStage: 'member',
      role: 'member',
      createdAt: '2026-11-25T10:00:00.000Z',
    });
  });

  it('toAdminMember never includes the password hash', () => {
    const admin = toAdminMember(memberRow());
    expect(admin).not.toHaveProperty('passwordHash');
    expect(admin.hasPassword).toBe(true);
    expect(JSON.stringify(admin)).not.toContain('argon2');
  });

  it('reads a malformed interests column as an empty list', () => {
    expect(toSessionUser(memberRow({ interests: 'oops' })).interests).toEqual([]);
  });
});
