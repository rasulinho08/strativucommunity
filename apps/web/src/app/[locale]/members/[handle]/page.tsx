import type { MemberProfile } from '@strativu/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { BadgeList } from '@/components/community/Badges';
import { MentorshipRequestForm } from '@/components/community/MentorshipRequestForm';
import { Stars } from '@/components/community/Stars';
import { Avatar } from '@/components/ui/Avatar';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { ApiClientError } from '@/lib/api/client';
import { serverApi } from '@/lib/api/server';

type Params = Promise<{ locale: Locale; handle: string }>;

async function load(handle: string): Promise<MemberProfile | null> {
  try {
    return await serverApi<MemberProfile>(`/members/${encodeURIComponent(handle)}`);
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null;
    throw error;
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { handle } = await params;
  const profile = await load(handle).catch(() => null);
  if (!profile) return { robots: { index: false } };
  return {
    title: profile.name,
    description: profile.headline || undefined,
    robots: profile.visibility === 'public' ? undefined : { index: false },
  };
}

const LINK_LABEL = { linkedin: 'LinkedIn', github: 'GitHub', website: 'Website', x: 'X' } as const;

export default async function MemberPage({ params }: { params: Params }) {
  const { locale, handle } = await params;
  setRequestLocale(locale);
  const profile = await load(handle);
  if (!profile) notFound();
  const [t, tAll, format] = await Promise.all([
    getTranslations('members.profile'),
    getTranslations(),
    getFormatter(),
  ]);
  const links = Object.entries(profile.links).filter(([, url]) => url) as [
    keyof typeof LINK_LABEL,
    string,
  ][];
  const m = profile.mentor;
  const stats = [
    { label: t('stats.points'), value: profile.points },
    { label: t('stats.events'), value: profile.stats.eventsAttended },
    { label: t('stats.posts'), value: profile.stats.postsPublished },
    { label: t('stats.mentoring'), value: profile.stats.mentoringSessions },
  ];

  return (
    <Container className="flex flex-col gap-8 pt-8 pb-8 md:pt-12">
      <section className="relative overflow-hidden rounded-panel border border-line bg-surface shadow-1">
        <div
          aria-hidden="true"
          className="h-28 bg-[radial-gradient(80%_140%_at_0%_0%,color-mix(in_oklab,var(--color-primary)_28%,transparent),transparent_60%),radial-gradient(70%_120%_at_100%_100%,color-mix(in_oklab,var(--color-accent)_18%,transparent),transparent_60%)] sm:h-36"
        />
        <div className="flex flex-col gap-5 px-6 pb-6 sm:px-8">
          <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">
            <Avatar name={profile.name} size="lg" />
            <p className="rounded-full bg-surface-2 px-3 py-1 text-sm font-semibold">
              {tAll('gamification.level', { level: profile.level })}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-title leading-tight">{profile.name}</h1>
            <p className="text-lead text-fg-muted">
              {profile.headline || tAll(`options.segments.${profile.segment}`)}
            </p>
            <p className="text-sm text-fg-subtle">
              @{profile.handle}
              {profile.location ? ` · ${profile.location}` : ''} ·{' '}
              {t('joined', {
                date: format.dateTime(new Date(profile.joinedAt), {
                  month: 'long',
                  year: 'numeric',
                }),
              })}
            </p>
          </div>
          {links.length ? (
            <ul className="flex flex-wrap gap-2">
              {links.map(([key, url]) => (
                <li key={key}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer me"
                    className="inline-flex min-h-9 items-center rounded-full border border-line-strong px-3 text-sm text-fg-muted hover:text-fg"
                  >
                    {LINK_LABEL[key]} ↗
                    <span className="sr-only"> {tAll('common.opensInNewTab')}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          <BadgeList badges={profile.badges} />
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-panel border border-line bg-surface p-4 shadow-1"
              >
                <dt className="text-sm text-fg-muted">{stat.label}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </dl>
          {profile.bio ? (
            <section aria-labelledby="about">
              <h2 id="about" className="mb-3 text-heading font-semibold">
                {t('about')}
              </h2>
              <p className="whitespace-pre-line text-fg-muted">{profile.bio}</p>
            </section>
          ) : null}
          {profile.skills.length ? (
            <section aria-labelledby="skills">
              <h2 id="skills" className="mb-3 text-heading font-semibold">
                {t('skills')}
              </h2>
              <ul className="flex flex-wrap gap-2">
                {profile.skills.map((s) => (
                  <li key={s} className="rounded-full bg-surface-2 px-3 py-1 text-sm">
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {profile.recentPosts.length ? (
            <section aria-labelledby="posts">
              <h2 id="posts" className="mb-3 text-heading font-semibold">
                {t('posts')}
              </h2>
              <ul className="flex flex-col divide-y divide-line rounded-panel border border-line bg-surface">
                {profile.recentPosts.map((post) => (
                  <li key={post.slug} className="p-4">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {post.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        {m ? (
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="flex flex-col gap-5 rounded-panel border border-line bg-surface p-6 shadow-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-heading font-semibold">{t('mentorTitle')}</h2>
                {m.rating !== null ? (
                  <span className="flex items-center gap-1 text-sm">
                    <Stars
                      value={m.rating}
                      label={tAll('mentors.ratingLabel', { rating: m.rating })}
                    />
                    {m.rating}
                  </span>
                ) : null}
              </div>
              <p className="text-sm text-fg-muted">{m.topics}</p>
              <ul className="flex flex-wrap gap-1.5">
                {m.expertise.map((tag) => (
                  <li key={tag} className="rounded-full border border-line px-2.5 py-0.5 text-xs">
                    {tag}
                  </li>
                ))}
              </ul>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-fg-subtle">{tAll('mentors.experience')}</dt>
                  <dd className="font-semibold">
                    {tAll('mentors.years', { count: m.yearsExperience })}
                  </dd>
                </div>
                <div>
                  <dt className="text-fg-subtle">{tAll('mentors.sessions')}</dt>
                  <dd className="font-semibold">{m.sessionsCompleted}</dd>
                </div>
                {m.availability ? (
                  <div className="col-span-2">
                    <dt className="text-fg-subtle">{t('availability')}</dt>
                    <dd>{m.availability}</dd>
                  </div>
                ) : null}
              </dl>
              <MentorshipRequestForm mentorId={profile.id} accepting={m.acceptingRequests} />
            </div>
          </aside>
        ) : null}
      </div>
    </Container>
  );
}
