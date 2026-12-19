import type { MemberDashboard } from '@strativu/shared';
import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { BadgeList, LevelProgress } from '@/components/community/Badges';
import { EventCard } from '@/components/community/cards';
import { FeedbackForm } from '@/components/community/FeedbackForm';
import { MentorshipList } from '@/components/community/MentorshipList';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { serverApi } from '@/lib/api/server';
import { requireUser } from '@/lib/auth/session';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'dashboard' });
  return { title: t('title'), robots: { index: false } };
}

function Card({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const id = `card-${title.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <section
      aria-labelledby={id}
      className={`flex min-w-0 flex-col gap-4 rounded-panel border border-line bg-surface p-5 shadow-1 sm:p-6 ${className ?? ''}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="font-semibold">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default async function DashboardPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requireUser(locale, '/dashboard');
  const [d, t, tAll, format] = await Promise.all([
    serverApi<MemberDashboard>('/account/dashboard'),
    getTranslations('dashboard'),
    getTranslations(),
    getFormatter(),
  ]);
  const firstName = user.name.split(/\s+/)[0] ?? user.name;

  return (
    <Container className="flex flex-col gap-8 pt-8 pb-8 md:pt-12">
      <header className="flex flex-col gap-2">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h1 className="font-display text-title">{t('greeting', { name: firstName })}</h1>
        <p className="text-fg-muted">{t('lead')}</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title={t('progress')} className="lg:col-span-2">
          <div className="grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
            <div className="flex flex-col">
              <span className="text-[2.75rem] leading-none font-semibold tabular-nums">
                {d.points}
              </span>
              <span className="text-sm text-fg-muted">{t('pointsLabel')}</span>
            </div>
            <LevelProgress points={d.points} level={d.level} />
          </div>
          <BadgeList badges={d.badges} />
          {d.badges.length === 0 ? <p className="text-sm text-fg-muted">{t('noBadges')}</p> : null}
          <Link
            href="/leaderboard"
            className="self-start text-sm text-accent underline-offset-4 hover:underline"
          >
            {t('seeLeaderboard')}
          </Link>
        </Card>

        <Card title={t('profileTitle')}>
          <div className="flex items-center gap-3">
            <div
              className="h-2 flex-1 rounded-full bg-surface-3"
              role="progressbar"
              aria-valuenow={d.profileCompleteness}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('completeness')}
            >
              <div
                className="h-full rounded-full bg-success"
                style={{ width: `${d.profileCompleteness}%` }}
              />
            </div>
            <span className="text-sm font-semibold tabular-nums">{d.profileCompleteness}%</span>
          </div>
          <p className="text-sm text-fg-muted">
            {d.profileCompleteness < 100 ? t('completeHint') : t('completeDone')}
          </p>
          <div className="mt-auto flex flex-wrap gap-2">
            <ButtonLink
              href="/profile#public"
              size="sm"
              variant={d.profileCompleteness < 100 ? 'primary' : 'secondary'}
            >
              {t('editProfile')}
            </ButtonLink>
            <ButtonLink href={`/members/${d.handle}`} size="sm" variant="secondary">
              {t('viewProfile')}
            </ButtonLink>
          </div>
        </Card>
      </div>

      {d.feedbackDue.length ? (
        <Card title={t('feedbackDue')}>
          <ul className="grid gap-5 md:grid-cols-2">
            {d.feedbackDue.slice(0, 2).map((item) => (
              <li
                key={`${item.kind}-${item.targetId}`}
                className="flex flex-col gap-3 rounded-control border border-line p-4"
              >
                <p className="text-sm font-semibold">{item.label}</p>
                <FeedbackForm kind={item.kind} targetId={item.targetId} compact />
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card
        title={t('upcoming')}
        action={
          <Link href="/events" className="text-sm text-accent underline-offset-4 hover:underline">
            {t('allEvents')}
          </Link>
        }
      >
        {d.upcomingEvents.length ? (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {d.upcomingEvents.map((e) => (
              <li key={e.id} className="flex [&>article]:flex-1">
                <EventCard event={e} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-muted">{t('noUpcoming')}</p>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card
          title={t('asMentee')}
          action={
            <Link
              href="/mentors"
              className="text-sm text-accent underline-offset-4 hover:underline"
            >
              {t('findMentor')}
            </Link>
          }
        >
          <MentorshipList items={d.mentorship.asMentee} role="mentee" />
        </Card>
        <Card
          title={t('asMentor')}
          action={
            d.mentorStatus ? (
              <span className="text-xs text-fg-muted">
                {tAll(`mentors.apply.status.${d.mentorStatus}`)}
              </span>
            ) : (
              <Link
                href="/mentors/apply"
                className="text-sm text-accent underline-offset-4 hover:underline"
              >
                {t('becomeMentor')}
              </Link>
            )
          }
        >
          {d.mentorStatus === 'approved' || d.mentorship.asMentor.length ? (
            <MentorshipList items={d.mentorship.asMentor} role="mentor" />
          ) : (
            <p className="text-sm text-fg-muted">{t('mentorPitch')}</p>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card
          title={t('posts')}
          action={
            <Link
              href="/blog/submit"
              className="text-sm text-accent underline-offset-4 hover:underline"
            >
              {t('writePost')}
            </Link>
          }
        >
          {d.submittedPosts.length ? (
            <ul className="flex flex-col divide-y divide-line">
              {d.submittedPosts.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  {p.status === 'published' ? (
                    <Link
                      href={`/blog/${p.slug}`}
                      className="truncate underline-offset-4 hover:underline"
                    >
                      {p.title}
                    </Link>
                  ) : (
                    <span className="truncate">{p.title}</span>
                  )}
                  <span className="shrink-0 text-xs text-fg-muted">
                    {tAll(`admin.blog.statuses.${p.status as 'draft' | 'pending' | 'published'}`)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fg-muted">{t('noPosts')}</p>
          )}
        </Card>
        <Card title={t('recentPoints')}>
          {d.recentPoints.length ? (
            <ul className="flex flex-col divide-y divide-line">
              {d.recentPoints.map((p, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0"
                >
                  <span>{tAll(`gamification.actions.${p.action}`)}</span>
                  <span className="flex items-center gap-3">
                    <span className="text-fg-subtle">
                      {format.relativeTime(new Date(p.createdAt))}
                    </span>
                    <span className="font-semibold text-success tabular-nums">+{p.points}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fg-muted">{t('noPoints')}</p>
          )}
        </Card>
      </div>

      <Card title={t('platformFeedback')}>
        <p className="text-sm text-fg-muted">{t('platformFeedbackLead')}</p>
        <FeedbackForm kind="platform" />
      </Card>
    </Container>
  );
}
