import { redirect } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';

/** Old confirmation URL; the post-signup page is now /welcome. */
export default async function JoinSuccessRedirect({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  redirect({ href: '/welcome', locale });
}
