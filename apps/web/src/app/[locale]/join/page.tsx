import { redirect } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';

/** /join was the original registration URL. Keep old links (and their UTM tags) working. */
export default async function JoinRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const query = Object.fromEntries(
    Object.entries(await searchParams).flatMap(([key, value]) =>
      typeof value === 'string' ? [[key, value]] : [],
    ),
  );
  redirect({ href: { pathname: '/signup', query }, locale });
}
