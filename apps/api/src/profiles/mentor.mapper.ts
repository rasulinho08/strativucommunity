import type { Language, MentorOffering, MentorProfile } from '@strativu/shared';
import type { MentorProfile as MentorRowModel } from '#/generated/prisma/client.js';
import { asStrings } from './profile.utils.js';

export type MentorRow = MentorRowModel;

export function toMentorProfile(
  row: MentorRow,
  stats: Pick<
    MentorProfile,
    | 'sessionsCompleted'
    | 'rating'
    | 'reviews'
    | 'acceptingRequests'
    | 'bookings'
    | 'sessionRating'
    | 'sessionReviews'
  >,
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
    calendlyUrl: row.calendlyUrl,
    bio: row.bio,
    achievements: asStrings(row.achievements),
    offerings: asOfferings(row.offerings),
    sessionMinutes: row.sessionMinutes,
    featured: row.featured,
    sortOrder: row.sortOrder,
    ...stats,
  };
}

function asOfferings(value: unknown): MentorOffering[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown) => {
    if (!item || typeof item !== 'object') return [];
    const o = item as Record<string, unknown>;
    if (typeof o.title !== 'string') return [];
    return [
      {
        title: o.title,
        description: typeof o.description === 'string' ? o.description : '',
        minutes: typeof o.minutes === 'number' ? o.minutes : 30,
      },
    ];
  });
}
