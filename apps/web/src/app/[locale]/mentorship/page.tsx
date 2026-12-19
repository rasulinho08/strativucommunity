import type { ProgramOverview } from '@strativu/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ShareButtons } from '@/components/community/ShareButtons';
import { ProgramMentorCard } from '@/components/mentorship/ProgramMentorCard';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import type { Locale } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { publicEnv } from '@/lib/env';
import { getSettings } from '@/lib/settings';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'mentorship' });
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: { canonical: `/${locale}/mentorship` },
    openGraph: { title: t('metaTitle'), description: t('metaDescription'), type: 'website' },
    twitter: {
      card: 'summary_large_image',
      title: t('metaTitle'),
      description: t('metaDescription'),
    },
  };
}

const STEPS = ['announce', 'open', 'learn', 'book', 'invite', 'feedback'] as const;
const RULES = ['prepare', 'onTime', 'cancel', 'focus', 'respect'] as const;
const FAQ = ['cost', 'who', 'howMany', 'language', 'afterwards', 'becomeMentor'] as const;

export default async function MentorshipPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, overview, settings] = await Promise.all([
    getTranslations('mentorship'),
    publicApi<ProgramOverview>('/mentorship', 120),
    getSettings(),
  ]);
  const s = overview?.settings ?? settings.mentorship;
  const az = locale === 'az';
  const intro = (az ? s.introAz : s.introEn) || t('intro');
  const frequency = (az ? s.frequencyAz : s.frequencyEn) || t('format.frequencyDefault');
  const priceNote =
    (az ? s.priceNoteAz : s.priceNoteEn) ||
    (s.pricing === 'free' ? t('format.freeNote') : t('format.paidNote'));
  const mentors = overview?.mentors ?? [];
  const url = `${publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')}/${locale}/mentorship`;

  const facts = [
    { label: t('format.duration'), value: t('minutes', { count: s.sessionMinutes }) },
    { label: t('format.frequency'), value: frequency },
    {
      label: t('format.limit'),
      value:
        s.participantLimit === null
          ? t('format.noLimit')
          : t('format.limitValue', { count: s.participantLimit }),
    },
    {
      label: t('format.price'),
      value: s.pricing === 'free' ? t('format.free') : t('format.paid'),
      note: priceNote,
    },
    { label: t('format.where'), value: t('format.whereValue') },
    {
      label: t('format.cancellation'),
      value: t('format.cancellationValue', { hours: s.cancellationHours }),
    },
  ];

  return (
    <>
      <section className="relative overflow-hidden border-b border-line/60">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_85%_0%,color-mix(in_oklab,var(--color-primary)_18%,transparent),transparent_70%),radial-gradient(50%_60%_at_0%_100%,color-mix(in_oklab,var(--color-accent)_12%,transparent),transparent_70%)]"
        />
        <Container className="relative grid gap-12 pt-14 pb-16 md:pt-20 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end">
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">{t('eyebrow')}</p>
              {s.pilot ? (
                <span className="rounded-full bg-primary-soft px-3 py-0.5 text-xs font-semibold text-accent">
                  {t('pilot')}
                </span>
              ) : null}
              {s.pricing === 'free' ? (
                <span className="rounded-full bg-success-soft px-3 py-0.5 text-xs font-semibold text-success">
                  {t('format.free')}
                </span>
              ) : null}
            </div>
            <h1 className="font-display text-display text-balance">{t('title')}</h1>
            <p className="max-w-2xl text-lead text-fg-muted">{intro}</p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="#mentors" size="lg">
                {t('ctaFind')}
              </ButtonLink>
              <ButtonLink href="/mentors/apply" size="lg" variant="secondary">
                {t('ctaMentor')}
              </ButtonLink>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-3 rounded-panel border border-line bg-surface/80 p-5 shadow-2 backdrop-blur">
            <div>
              <dt className="text-xs text-fg-subtle">{t('stats.mentors')}</dt>
              <dd className="text-3xl font-semibold tabular-nums">
                {overview?.stats.mentors ?? 0}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-fg-subtle">{t('stats.sessions')}</dt>
              <dd className="text-3xl font-semibold tabular-nums">
                {overview?.stats.bookings ?? 0}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-fg-subtle">{t('stats.rating')}</dt>
              <dd className="text-3xl font-semibold tabular-nums">
                {overview?.stats.rating ?? '—'}
              </dd>
            </div>
          </dl>
        </Container>
      </section>

      {s.status !== 'open' ? (
        <Container className="pt-8">
          <p
            role="status"
            className="rounded-panel border border-line-strong bg-surface-2 p-4 text-sm"
          >
            {s.status === 'paused' ? t('pausedNotice') : t('closedNotice')}
          </p>
        </Container>
      ) : null}

      <section aria-labelledby="how" className="border-b border-line/60">
        <Container className="flex flex-col gap-10 py-16 md:py-20">
          <div className="flex max-w-2xl flex-col gap-3">
            <p className="eyebrow">{t('how.eyebrow')}</p>
            <h2 id="how" className="font-display text-title text-balance">
              {t('how.title')}
            </h2>
          </div>
          <ol className="grid gap-px overflow-hidden rounded-panel border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step} className="flex flex-col gap-2 bg-surface p-6">
                <span className="font-mono text-xs text-accent">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="font-semibold">{t(`how.${step}.title`)}</h3>
                <p className="text-sm text-fg-muted">{t(`how.${step}.body`)}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section
        id="mentors"
        aria-labelledby="mentors-title"
        className="scroll-mt-28 border-b border-line/60"
      >
        <Container className="flex flex-col gap-8 py-16 md:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex max-w-2xl flex-col gap-3">
              <p className="eyebrow">{t('mentorsEyebrow')}</p>
              <h2 id="mentors-title" className="font-display text-title text-balance">
                {t('mentorsTitle')}
              </h2>
              <p className="text-fg-muted">{t('mentorsLead')}</p>
            </div>
          </div>
          {mentors.length ? (
            <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {mentors.map((m) => (
                <li key={m.id}>
                  <ProgramMentorCard mentor={m} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-start gap-4 rounded-panel border border-dashed border-line-strong p-8">
              <p className="text-heading font-semibold">{t('emptyTitle')}</p>
              <p className="max-w-xl text-fg-muted">{t('emptyBody')}</p>
              <ButtonLink href="/mentors/apply">{t('ctaMentor')}</ButtonLink>
            </div>
          )}
        </Container>
      </section>

      <section aria-labelledby="format" className="border-b border-line/60">
        <Container className="grid gap-10 py-16 md:py-20 lg:grid-cols-2 lg:gap-16">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <p className="eyebrow">{t('format.eyebrow')}</p>
              <h2 id="format" className="font-display text-title text-balance">
                {t('format.title')}
              </h2>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2">
              {facts.map((f) => (
                <div key={f.label} className="rounded-panel border border-line bg-surface p-4">
                  <dt className="text-sm text-fg-muted">{f.label}</dt>
                  <dd className="font-semibold">{f.value}</dd>
                  {f.note ? <dd className="mt-1 text-xs text-fg-subtle">{f.note}</dd> : null}
                </div>
              ))}
            </dl>
          </div>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <p className="eyebrow">{t('rules.eyebrow')}</p>
              <h2 className="font-display text-title text-balance">{t('rules.title')}</h2>
            </div>
            <ul className="flex flex-col gap-4">
              {RULES.map((rule) => (
                <li key={rule} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                  />
                  <p className="text-fg-muted">
                    <span className="font-semibold text-fg">{t(`rules.${rule}.title`)}</span>{' '}
                    {t(`rules.${rule}.body`, { hours: s.cancellationHours })}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <section aria-labelledby="faq" className="border-b border-line/60">
        <Container className="grid gap-10 py-16 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div className="flex flex-col gap-3">
            <p className="eyebrow">FAQ</p>
            <h2 id="faq" className="font-display text-title">
              {t('faq.title')}
            </h2>
          </div>
          <div className="flex flex-col divide-y divide-line rounded-panel border border-line bg-surface">
            {FAQ.map((q) => (
              <details key={q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {t(`faq.${q}.q`)}
                  <span
                    aria-hidden="true"
                    className="text-xl text-fg-subtle transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="pt-2 text-fg-muted">
                  {t(`faq.${q}.a`, { minutes: s.sessionMinutes })}
                </p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      <section aria-labelledby="become">
        <Container className="py-16 md:py-20">
          <div className="relative flex flex-col gap-6 overflow-hidden rounded-panel bg-[image:var(--gradient-brand)] p-8 text-on-primary sm:p-12 md:flex-row md:items-center md:justify-between">
            <div className="flex max-w-xl flex-col gap-3">
              <h2 id="become" className="font-display text-title text-balance">
                {t('becomeTitle')}
              </h2>
              <p className="opacity-90">{t('becomeBody')}</p>
            </div>
            <ButtonLink
              href="/mentors/apply"
              size="lg"
              variant="secondary"
              className="border-transparent bg-surface text-fg shadow-2 hover:bg-surface-2"
            >
              {t('ctaMentor')}
            </ButtonLink>
          </div>
          <div className="mt-8">
            <ShareButtons url={url} title={t('shareTitle')} />
          </div>
        </Container>
      </section>
    </>
  );
}
