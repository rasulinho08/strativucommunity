import type { BlogList, ProgramOverview } from '@strativu/shared';
import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { publicEnv } from '@/lib/env';

/** Regenerated at most once an hour. */
export const revalidate = 3600;

const PAGES = [
  '',
  '/events',
  '/mentorship',
  '/team',
  '/mentors',
  '/members',
  '/leaderboard',
  '/blog',
  '/signup',
  '/login',
  '/privacy',
  '/terms',
  '/cookies',
  '/about',
  '/code-of-conduct',
  '/contact',
];

async function blogSlugs(): Promise<{ slug: string; publishedAt: string | null }[]> {
  const posts: { slug: string; publishedAt: string | null }[] = [];
  // publicApi sends the proxy secret and returns null when the API can't be reached (e.g. during
  // a build without it); then only the static pages are listed.
  for (let page = 1; page <= 20; page += 1) {
    const list = await publicApi<BlogList>(`/blog/posts?page=${page}`, 3600);
    if (!list) break;
    posts.push(...list.items.map(({ slug, publishedAt }) => ({ slug, publishedAt })));
    if (page >= list.totalPages) break;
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
        path === '' || path === '/blog' || path === '/events' || path === '/mentorship'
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
  const program = await publicApi<ProgramOverview>('/mentorship', 3600);
  const mentors = (program?.mentors ?? []).flatMap((m) =>
    routing.locales.map((locale) => ({
      url: `${site}/${locale}/mentorship/${m.handle}`,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
  );
  return [...pages, ...posts, ...mentors];
}
