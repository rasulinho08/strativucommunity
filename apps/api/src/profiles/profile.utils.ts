import type { ProfileLinks } from '@strativu/shared';

export const EMPTY_LINKS: ProfileLinks = { linkedin: null, github: null, website: null, x: null };

export function asStrings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

export function asLinks(value: unknown): ProfileLinks {
  if (!value || typeof value !== 'object') return EMPTY_LINKS;
  const v = value as Record<string, unknown>;
  const pick = (key: keyof ProfileLinks) =>
    typeof v[key] === 'string' ? (v[key] as string) : null;
  return {
    linkedin: pick('linkedin'),
    github: pick('github'),
    website: pick('website'),
    x: pick('x'),
  };
}

/** 0–100. Each part of a useful profile counts. */
export function profileCompleteness(profile: {
  headline: string;
  bio: string;
  location: string;
  skills: string[];
  links: ProfileLinks;
}): number {
  let score = 20; // name + handle always exist
  if (profile.headline.trim().length >= 10) score += 20;
  if (profile.bio.trim().length >= 60) score += 20;
  if (profile.location.trim()) score += 10;
  if (profile.skills.length >= 3) score += 15;
  if (Object.values(profile.links).some(Boolean)) score += 15;
  return score;
}
