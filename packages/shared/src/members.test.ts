import { describe, expect, it } from 'vitest';
import { createMemberSchema } from './members.js';

const valid = {
  name: '  Aysel Məmmədova ',
  email: '  Aysel@Example.COM ',
  segment: 'developer',
  interests: ['ai', 'startups'],
  language: 'az',
  consent: true,
} as const;

describe('createMemberSchema', () => {
  it('trims the name and normalises the email to lowercase', () => {
    const parsed = createMemberSchema.parse(valid);
    expect(parsed.name).toBe('Aysel Məmmədova');
    expect(parsed.email).toBe('aysel@example.com');
  });

  it('requires consent to be literally true', () => {
    expect(createMemberSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
    expect(createMemberSchema.safeParse({ ...valid, consent: 'true' }).success).toBe(false);
  });

  it('rejects more than 10 interests', () => {
    const interests = Array.from({ length: 11 }, (_, i) => `topic-${i}`);
    expect(createMemberSchema.safeParse({ ...valid, interests }).success).toBe(false);
  });

  it('rejects names that are too short and unknown segments', () => {
    expect(createMemberSchema.safeParse({ ...valid, name: 'A' }).success).toBe(false);
    expect(createMemberSchema.safeParse({ ...valid, segment: 'astronaut' }).success).toBe(false);
  });

  it('accepts optional UTM fields', () => {
    const parsed = createMemberSchema.parse({
      ...valid,
      utmSource: 'linkedin',
      utmMedium: 'social',
      utmCampaign: 'launch',
    });
    expect(parsed.utmSource).toBe('linkedin');
  });
});
