import type { MentorCardList } from '@strativu/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { MentorCard } from '@/components/community/cards';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { serverApi } from '@/lib/api/server';
import { cn } from '@/lib/cn';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'mentors' });
  return {
    title: t('title'),
    description: t('lead'),
    alternates: { canonical: `/${locale}/mentors` },
  };
}

export default async function MentorsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ expertise?: string; q?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { expertise, q } = await searchParams;
  const t = await getTranslations('mentors');
  const query = new URLSearchParams({
    ...(expertise ? { expertise } : {}),
    ...(q ? { q } : {}),
  }).toString();
  const [list, all] = await Promise.all([
    serverApi<MentorCardList>(`/mentors${query ? `?${query}` : ''}`).catch(() => null),
    serverApi<MentorCardList>('/mentors').catch(() => null),
  ]);
  const tags = [...new Set((all?.items ?? []).flatMap((m) => m.mentor.expertise))].sort((a, b) =>
    a.localeCompare(b),
  );
  const chip =
    'inline-flex min-h-9 items-center rounded-full border px-4 text-sm transition-colors aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-on-primary';

  return (
    <Container className="flex flex-col gap-10 pt-10 pb-8 md:pt-16">
      <header className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="eyebrow">{t('eyebrow')}</p>
          <h1 className="font-display text-display text-balance">{t('title')}</h1>
          <p className="text-lead text-fg-muted">{t('lead')}</p>
        </div>
        <ButtonLink href="/mentors/apply" variant="secondary">
          {t('becomeMentor')}
        </ButtonLink>
      </header>

      {tags.length ? (
        <nav aria-label={t('filterLabel')}>
          <ul className="flex flex-wrap gap-2">
            <li>
              <Link
                href="/mentors"
                aria-current={!expertise ? 'page' : undefined}
                className={cn(chip, 'border-line-strong')}
              >
                {t('all')}
              </Link>
            </li>
            {tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/mentors?expertise=${encodeURIComponent(tag)}`}
                  aria-current={expertise?.toLowerCase() === tag.toLowerCase() ? 'page' : undefined}
                  className={cn(chip, 'border-line-strong text-fg-muted hover:text-fg')}
                >
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {list === null ? (
        <p role="status" className="rounded-panel border border-line p-8 text-center text-fg-muted">
          {t('unavailable')}
        </p>
      ) : list.items.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-panel border border-dashed border-line-strong p-10 text-center">
          <p className="text-heading font-semibold">{t('emptyTitle')}</p>
          <p className="max-w-md text-fg-muted">{t('emptyBody')}</p>
          <ButtonLink href="/mentors/apply">{t('becomeMentor')}</ButtonLink>
        </div>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {list.items.map((mentor) => (
            <li key={mentor.id} className="flex [&>article]:flex-1">
              <MentorCard mentor={mentor} />
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
