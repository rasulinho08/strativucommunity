import type { MentorPage, MentorshipSettings } from '@strativu/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Markdown } from '@/components/blog/Markdown';
import { ShareButtons } from '@/components/community/ShareButtons';
import { MentorshipRequestForm } from '@/components/community/MentorshipRequestForm';
import { CalendlyBooking } from '@/components/mentorship/CalendlyBooking';
import { Avatar } from '@/components/ui/Avatar';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { publicEnv } from '@/lib/env';
import { getSettings } from '@/lib/settings';

type Params = Promise<{ locale: Locale; handle: string }>;

const load = (handle: string) =>
  publicApi<MentorPage>(`/mentorship/mentors/${encodeURIComponent(handle)}`, 60);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, handle } = await params;
  const mentor = await load(handle);
  if (!mentor) return { robots: { index: false } };
  const t = await getTranslations({ locale, namespace: 'mentorship.page' });
  const title = t('metaTitle', { name: mentor.name });
  const description = mentor.mentor.topics.slice(0, 180);
  return {
    title,
    description,
    alternates: { canonical: `/${locale}/mentorship/${mentor.handle}` },
    openGraph: { title, description, type: 'profile' },
    twitter: { card: 'summary_large_image', title, description },
  };
}

const LINK_LABEL = { linkedin: 'LinkedIn', github: 'GitHub', website: 'Website', x: 'X' } as const;

export default async function MentorProgramPage({ params }: { params: Params }) {
  const { locale, handle } = await params;
  setRequestLocale(locale);
  const [mentor, settings, t, tAll] = await Promise.all([
    load(handle),
    getSettings(),
    getTranslations('mentorship.page'),
    getTranslations('mentorship'),
  ]);
  if (!mentor) notFound();
  const m = mentor.mentor;
  const s: MentorshipSettings = settings.mentorship;
  const url = `${publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')}/${locale}/mentorship/${mentor.handle}`;
  const links = Object.entries(mentor.links).filter(([, v]) => v) as [
    keyof typeof LINK_LABEL,
    string,
  ][];
  const facts = [
    { label: tAll('experienceLabel'), value: tAll('years', { count: m.yearsExperience }) },
    { label: tAll('format.duration'), value: tAll('minutes', { count: m.sessionMinutes }) },
    {
      label: t('languages'),
      value: m.languages.map((l) => (l === 'az' ? 'Azərbaycanca' : 'English')).join(', '),
    },
    { label: t('formats'), value: m.formats.map((f) => tAll(`formatsValue.${f}`)).join(', ') },
  ];

  return (
    <Container className="flex flex-col gap-10 pt-8 pb-8 md:pt-12">
      <Link
        href="/mentorship"
        className="inline-flex min-h-11 items-center gap-2 self-start text-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline"
      >
        <Icon name="arrowLeft" className="size-4" />
        {t('back')}
      </Link>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
        <div className="flex min-w-0 flex-col gap-8">
          <header className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <Avatar name={mentor.name} size="lg" />
              <div>
                <p className="eyebrow">{tAll('eyebrow')}</p>
                <h1 className="font-display text-title leading-tight">{mentor.name}</h1>
                <p className="text-fg-muted">
                  {[m.role, m.company].filter(Boolean).join(' · ') || mentor.headline}
                </p>
              </div>
            </div>
            <p className="text-lead text-fg-muted">{m.topics}</p>
            <ul className="flex flex-wrap gap-2" aria-label={tAll('expertise')}>
              {m.expertise.map((tag) => (
                <li key={tag} className="rounded-full border border-line-strong px-3 py-1 text-sm">
                  {tag}
                </li>
              ))}
            </ul>
            {links.length ? (
              <ul className="flex flex-wrap gap-2">
                {links.map(([key, href]) => (
                  <li key={key}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center rounded-full bg-surface-2 px-3 text-sm hover:bg-surface-3"
                    >
                      {LINK_LABEL[key]} ↗
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </header>

          <dl className="grid grid-cols-2 gap-3">
            {facts.map((f) => (
              <div key={f.label} className="rounded-panel border border-line bg-surface p-4">
                <dt className="text-sm text-fg-muted">{f.label}</dt>
                <dd className="font-semibold">{f.value}</dd>
              </div>
            ))}
          </dl>

          {m.achievements.length ? (
            <section aria-labelledby="achievements" className="flex flex-col gap-3">
              <h2 id="achievements" className="text-heading font-semibold">
                {t('achievements')}
              </h2>
              <ul className="flex flex-col gap-2">
                {m.achievements.map((a) => (
                  <li key={a} className="flex gap-3">
                    <span aria-hidden="true" className="text-accent">
                      ✓
                    </span>
                    {a}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {m.bio || mentor.memberBio ? (
            <section aria-labelledby="about" className="flex flex-col gap-3">
              <h2 id="about" className="text-heading font-semibold">
                {t('about')}
              </h2>
              <Markdown>{m.bio || mentor.memberBio}</Markdown>
            </section>
          ) : null}

          {m.offerings.length ? (
            <section aria-labelledby="offerings" className="flex flex-col gap-3">
              <h2 id="offerings" className="text-heading font-semibold">
                {t('offerings')}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {m.offerings.map((o) => (
                  <li
                    key={o.title}
                    className="flex flex-col gap-1 rounded-panel border border-line bg-surface p-4"
                  >
                    <p className="font-semibold">{o.title}</p>
                    {o.description ? (
                      <p className="text-sm text-fg-muted">{o.description}</p>
                    ) : null}
                    <p className="mt-auto pt-2 text-xs text-fg-subtle">
                      {tAll('minutes', { count: o.minutes })}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <ShareButtons url={url} title={t('shareTitle', { name: mentor.name })} />
        </div>

        <aside
          id="book"
          className="flex scroll-mt-28 flex-col gap-4 lg:sticky lg:top-28 lg:self-start"
        >
          <div className="flex flex-col gap-5 rounded-panel border border-line bg-surface p-6 shadow-2 sm:p-8">
            <div className="flex flex-col gap-2">
              <h2 className="text-heading font-semibold">{t('bookTitle')}</h2>
              <p className="text-sm text-fg-muted">
                {s.pricing === 'free'
                  ? t('bookLeadFree', { minutes: m.sessionMinutes })
                  : t('bookLead', { minutes: m.sessionMinutes })}
              </p>
            </div>
            {s.status !== 'open' ? (
              <p role="status" className="rounded-control bg-surface-2 p-4 text-sm">
                {s.status === 'paused' ? tAll('pausedNotice') : tAll('closedNotice')}
              </p>
            ) : m.calendlyUrl ? (
              <CalendlyBooking
                calendlyUrl={m.calendlyUrl}
                mentorHandle={mentor.handle}
                mentorName={mentor.name}
              />
            ) : (
              <>
                <p className="text-sm text-fg-muted">{t('noCalendly')}</p>
                <MentorshipRequestForm mentorId={mentor.id} accepting={m.acceptingRequests} />
              </>
            )}
          </div>
          {s.feedbackEnabled ? (
            <p className="text-sm text-fg-muted">
              {t('hadSession')}{' '}
              <Link
                href={`/mentorship/${mentor.handle}/feedback`}
                className="font-semibold text-accent underline-offset-4 hover:underline"
              >
                {t('leaveFeedback')}
              </Link>
            </p>
          ) : null}
        </aside>
      </div>
    </Container>
  );
}
