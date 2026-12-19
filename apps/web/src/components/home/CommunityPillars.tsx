import type { ProgramOverview } from '@strativu/shared';
import { getTranslations } from 'next-intl/server';
import { ProgramMentorCard } from '@/components/mentorship/ProgramMentorCard';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import { publicApi } from '@/lib/api/public';

const PILLARS = ['events', 'mentors', 'blog', 'profile'] as const;
const HREF = {
  events: '/events',
  mentors: '/mentorship',
  blog: '/blog',
  profile: '/members',
} as const;

/** What membership gives you, and the first mentors (cached for five minutes). */
export async function CommunityPillars() {
  const [t, mentors] = await Promise.all([
    getTranslations('home.pillars'),
    publicApi<ProgramOverview>('/mentorship', 300),
  ]);
  const featured = (mentors?.mentors ?? []).slice(0, 3);

  return (
    <section aria-labelledby="pillars-title" className="border-t border-line/60">
      <Container className="flex flex-col gap-12 py-20">
        <div className="flex max-w-2xl flex-col gap-4">
          <p className="eyebrow">{t('eyebrow')}</p>
          <h2 id="pillars-title" className="font-display text-title text-balance">
            {t('title')}
          </h2>
          <p className="text-fg-muted">{t('lead')}</p>
        </div>
        <ul className="grid gap-px overflow-hidden rounded-panel border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar, i) => (
            <li
              key={pillar}
              className="relative flex flex-col gap-3 bg-surface p-6 transition-colors focus-within:bg-surface-2 hover:bg-surface-2"
            >
              <span className="font-mono text-xs text-accent">0{i + 1}</span>
              <h3 className="text-lg font-semibold">
                <Link href={HREF[pillar]} className="after:absolute after:inset-0">
                  {t(`${pillar}.title`)}
                </Link>
              </h3>
              <p className="text-sm text-fg-muted">{t(`${pillar}.body`)}</p>
            </li>
          ))}
        </ul>
        {featured.length ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h3 className="text-heading font-semibold">{t('mentorsTitle')}</h3>
              <Link
                href="/mentors"
                className="text-sm text-accent underline-offset-4 hover:underline"
              >
                {t('allMentors')}
              </Link>
            </div>
            <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {featured.map((m) => (
                <li key={m.id} className="flex [&>article]:flex-1">
                  <ProgramMentorCard mentor={m} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-4 rounded-panel border border-dashed border-line-strong p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-fg-muted">{t('mentorsEmpty')}</p>
            <ButtonLink href="/mentors/apply" variant="secondary">
              {t('becomeMentor')}
            </ButtonLink>
          </div>
        )}
      </Container>
    </section>
  );
}
