import 'server-only';
import type { SessionUser } from '@strativu/shared';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { redirect } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { ApiClientError } from '@/lib/api/client';
import { serverApi } from '@/lib/api/server';

/** The signed-in visitor, or null. Cached for the duration of one request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  try {
    return await serverApi<SessionUser>('/auth/me');
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 401) return null;
    throw error;
  }
});

/** For member-only pages: the user, or a redirect to log in and come back. */
export async function requireUser(locale: Locale, returnTo: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect({ href: { pathname: '/login', query: { next: returnTo } }, locale });
  }
  return user!;
}

/** For admin pages: non-admins get a 404 so the admin area isn't advertised. */
export async function requireAdmin(locale: Locale, returnTo: string): Promise<SessionUser> {
  const user = await requireUser(locale, returnTo);
  if (user.role !== 'admin') notFound();
  return user;
}

/** Only allow redirects to paths on this site (no "//evil.com" or absolute URLs). */
export function safeReturnPath(value: string | string[] | undefined): string | undefined {
  const path = Array.isArray(value) ? value[0] : value;
  return path && path.startsWith('/') && !path.startsWith('//') && !path.includes('\\')
    ? path
    : undefined;
}
