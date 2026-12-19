import type { Language, MentorProfile } from '@strativu/shared';
import type { MentorProfile as MentorRowModel } from '#/generated/prisma/client.js';
import { asStrings } from './profile.utils.js';

export type MentorRow = MentorRowModel;

export function toMentorProfile(
  row: MentorRow,
  stats: Pick<MentorProfile, 'sessionsCompleted' | 'rating' | 'reviews' | 'acceptingRequests'>,
): MentorProfile {
  return {
    memberId: row.memberId,
    status: row.status,
    expertise: asStrings(row.expertise),
    topics: row.topics,
    company: row.company,
    role: row.role,
    yearsExperience: row.yearsExperience,
    formats: asStrings(row.formats).filter(
      (f): f is 'online' | 'offline' => f === 'online' || f === 'offline',
    ),
    availability: row.availability,
    monthlyCapacity: row.monthlyCapacity,
    languages: asStrings(row.languages).filter((l): l is Language => l === 'az' || l === 'en'),
    ...stats,
  };
}
