import { MEMBER_SEGMENTS, type MemberCardList } from '@strativu/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Pagination } from '@/components/admin/Pagination';
import { MemberCard } from '@/components/community/cards';
import { buttonClasses } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import type { Locale } from '@/i18n/routing';
import { firstParam, toQueryString, type SearchParams } from '@/lib/admin';
import { serverApi } from '@/lib/api/server';
import { getSessionUser } from '@/lib/auth/session';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'members' });
  return { title: t('title'), description: t('lead') };
}

export default async function MembersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = await searchParams;
  const q = firstParam(raw.q);
  const segment = firstParam(raw.segment);
  const page = Number(firstParam(raw.page)) || 1;
  const [t, tAll, user, list] = await Promise.all([
    getTranslations('members'),
    getTranslations(),
    getSessionUser().catch(() => null),
    serverApi<MemberCardList>(
      `/members${toQueryString({ q, segment, page: page > 1 ? page : undefined })}`,
    ).catch(() => null),
  ]);

  return (
    <Container className="flex flex-col gap-8 pt-10 pb-8 md:pt-16">
      <header className="flex max-w-2xl flex-col gap-3">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h1 className="font-display text-display text-balance">{t('title')}</h1>
        <p className="text-lead text-fg-muted">{user ? t('lead') : t('leadSignedOut')}</p>
      </header>
      <form
        role="search"
        aria-label={t('searchLabel')}
        className="grid gap-4 rounded-panel border border-line bg-surface p-4 shadow-1 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] md:items-end"
      >
        <TextField
          label={t('search')}
          name="q"
          type="search"
          defaultValue={q ?? ''}
          maxLength={80}
        />
        <SelectField
          label={t('segment')}
          name="segment"
          defaultValue={segment ?? ''}
          options={[
            { value: '', label: t('allSegments') },
            ...MEMBER_SEGMENTS.map((s) => ({ value: s, label: tAll(`options.segments.${s}`) })),
          ]}
        />
        <button type="submit" className={buttonClasses()}>
          <Icon name="search" />
          {t('apply')}
        </button>
      </form>
      {list === null ? (
        <p role="status" className="rounded-panel border border-line p-8 text-center text-fg-muted">
          {t('unavailable')}
        </p>
      ) : list.items.length === 0 ? (
        <p className="rounded-panel border border-dashed border-line-strong p-10 text-center text-fg-muted">
          {t('empty')}
        </p>
      ) : (
        <>
          <p className="text-sm text-fg-muted" aria-live="polite">
            {t('count', { count: list.total })}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.items.map((member) => (
              <li key={member.id} className="flex [&>article]:flex-1">
                <MemberCard member={member} />
              </li>
            ))}
          </ul>
          <Pagination
            page={list.page}
            totalPages={list.totalPages}
            href={(p) => `/members${toQueryString({ q, segment, page: p > 1 ? p : undefined })}`}
          />
        </>
      )}
    </Container>
  );
}
