import type { BlogList } from '@strativu/shared';
import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { apiRequest } from '@/lib/api/client';
import { publicEnv } from '@/lib/env';
import { apiBaseUrl } from '@/lib/server-env';

/** Regenerated at most once an hour. */
export const revalidate = 3600;

const PAGES = [
  '',
  '/events',
  '/mentors',
  '/members',
  '/leaderboard',
  '/blog',
  '/signup',
  '/login',
  '/privacy',
  '/terms',
  '/cookies',
];

async function blogSlugs(): Promise<{ slug: string; publishedAt: string | null }[]> {
  const posts: { slug: string; publishedAt: string | null }[] = [];
  try {
    for (let page = 1; page <= 20; page += 1) {
      const list = await apiRequest<BlogList>(`/blog/posts?page=${page}`, {}, apiBaseUrl);
      posts.push(...list.items.map(({ slug, publishedAt }) => ({ slug, publishedAt })));
      if (page >= list.totalPages) break;
    }
  } catch {
    // API not reachable (e.g. during a build without it): list the static pages only.
  }
  return posts;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  const alternates = (path: string) => ({
    languages: Object.fromEntries(
      routing.locales.map((locale) => [locale, `${site}/${locale}${path}`]),
    ),
  });
  const pages = routing.locales.flatMap((locale) =>
    PAGES.map((path) => ({
      url: `${site}/${locale}${path}`,
      changeFrequency:
        path === '' || path === '/blog' || path === '/events'
          ? ('daily' as const)
          : ('monthly' as const),
      priority: path === '' ? 1 : path === '/blog' ? 0.8 : 0.5,
      alternates: alternates(path),
    })),
  );
  const posts = (await blogSlugs()).flatMap((post) =>
    routing.locales.map((locale) => ({
      url: `${site}/${locale}/blog/${post.slug}`,
      lastModified: post.publishedAt ?? undefined,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  );
  return [...pages, ...posts];
}
