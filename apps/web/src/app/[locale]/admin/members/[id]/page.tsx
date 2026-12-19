import { INTEREST_OPTIONS, type AdminMember, type InterestOption } from '@strativu/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { AdminMemberControls } from '@/components/admin/AdminMemberControls';
import { MemberActivityPanel } from '@/components/admin/MemberActivityPanel';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Icon } from '@/components/ui/Icon';
import { Panel } from '@/components/ui/Panel';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { ApiClientError } from '@/lib/api/client';
import { serverApi } from '@/lib/api/server';
import { requireAdmin } from '@/lib/auth/session';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return { title: t('adminTitle'), robots: { index: false, follow: false } };
}

/** Interests are stored as free strings; only known keys have translated labels. */
function isInterestOption(key: string): key is InterestOption {
  return (INTEREST_OPTIONS as readonly string[]).includes(key);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminMemberPage({
  params,
}: {
  params: Promise<{ locale: Locale; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireAdmin(locale, `/admin/members/${id}`);
  if (!UUID.test(id)) notFound();

  let member: AdminMember;
  try {
    member = await serverApi<AdminMember>(`/admin/members/${id}`);
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) notFound();
    throw error;
  }

  const t = await getTranslations();
  const format = await getFormatter();
  // Date and time formatted separately: some locales join dateStyle+timeStyle with "/".
  const date = (value: string | null) =>
    value
      ? `${format.dateTime(new Date(value), { dateStyle: 'long' })}, ${format.dateTime(new Date(value), { timeStyle: 'short' })}`
      : null;
  const notSet = <span className="text-fg-muted">{t('common.notSet')}</span>;

  const rows: { label: string; value: ReactNode }[] = [
    { label: t('fields.email'), value: <span className="break-all">{member.email}</span> },
    { label: t('admin.members.columns.segment'), value: t(`options.segments.${member.segment}`) },
    {
      label: t('admin.member.interests'),
      value: member.interests.length
        ? member.interests
            .map((key) => (isInterestOption(key) ? t(`options.interests.${key}`) : key))
            .join(', ')
        : notSet,
    },
    {
      label: t('admin.member.language'),
      value: member.language === 'az' ? 'Azərbaycanca' : 'English',
    },
    { label: t('admin.member.joined'), value: date(member.createdAt) },
    { label: t('admin.member.consent'), value: date(member.consentAt) },
    {
      label: t('admin.member.lastLogin'),
      value: date(member.lastLoginAt) ?? (
        <span className="text-fg-muted">{t('admin.member.never')}</span>
      ),
    },
    {
      label: t('admin.member.account'),
      value: member.hasPassword ? t('admin.member.hasPassword') : t('admin.member.noPassword'),
    },
    { label: t('admin.member.utmSource'), value: member.utmSource ?? notSet },
    { label: t('admin.member.utmMedium'), value: member.utmMedium ?? notSet },
    { label: t('admin.member.utmCampaign'), value: member.utmCampaign ?? notSet },
  ];

  return (
    <div className="flex flex-col gap-8 pb-8">
      <Link
        href="/admin/members"
        className="inline-flex min-h-11 items-center gap-2 self-start rounded-control text-sm font-semibold text-accent hover:underline"
      >
        <Icon name="arrowLeft" />
        {t('admin.member.back')}
      </Link>

      <div className="flex flex-col gap-4 rounded-panel border border-line bg-surface/50 p-5 sm:flex-row sm:items-center sm:p-8">
        <Avatar name={member.name} size="md" className="text-xl" />
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="font-display text-title leading-tight break-words">{member.name}</h1>
          <p className="break-all text-fg-muted">{member.email}</p>
          <div className="flex flex-wrap gap-2">
            <Badge>{t(`options.segments.${member.segment}`)}</Badge>
            <Badge>
              {t('profile.stage', { stage: t(`options.journeyStages.${member.journeyStage}`) })}
            </Badge>
            {member.role === 'admin' ? (
              <Badge tone="accent">{t('options.roles.admin')}</Badge>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
        <Panel aria-labelledby="details-title">
          <h2 id="details-title" className="mb-4 text-heading font-semibold">
            {t('admin.member.detailsTitle')}
          </h2>
          <dl className="divide-y divide-line/70">
            {rows.map(({ label, value }) => (
              <div
                key={label}
                className="grid gap-1 py-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4"
              >
                <dt className="text-sm text-fg-muted">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel>
          <AdminMemberControls member={member} />
        </Panel>
      </div>

      <MemberActivityPanel memberId={member.id} />
    </div>
  );
}
