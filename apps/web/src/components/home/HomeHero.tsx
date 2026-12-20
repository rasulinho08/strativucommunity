import type { SpotlightItem } from '@strativu/shared';
import { getLocale, getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { Spotlight, type SpotlightSlide } from './Spotlight';

const FALLBACK = [
  { key: 'join', href: '/signup', tone: 'blue' },
  { key: 'events', href: '/events', tone: 'violet' },
  { key: 'blog', href: '/blog', tone: 'emerald' },
] as const;

/**
 * Opens the home page with what's on right now (admin "Spotlight" posters, or three built-in
 * slides when none are live), then the community's promise in one quiet line.
 */
export async function HomeHero() {
  const [t, locale, live] = await Promise.all([
    getTranslations('home'),
    getLocale() as Promise<Locale>,
    publicApi<SpotlightItem[]>('/spotlight', 60),
  ]);

  const slides: SpotlightSlide[] = live?.length
    ? live.map((item) => ({
        id: item.id,
        kicker: item.kicker[locale] || item.kicker.az,
        title: item.title[locale] || item.title.az,
        body: item.body[locale] || item.body.az,
        cta: item.cta[locale] || item.cta.az || t('spotlight.defaultCta'),
        href: item.href,
        image: item.image,
        tone: item.tone,
      }))
    : FALLBACK.map((slide) => ({
        id: slide.key,
        kicker: t(`spotlight.fallback.${slide.key}.kicker`),
        title: t(`spotlight.fallback.${slide.key}.title`),
        body: t(`spotlight.fallback.${slide.key}.body`),
        cta: t(`spotlight.fallback.${slide.key}.cta`),
        href: slide.href,
        image: null,
        tone: slide.tone,
      }));

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-12rem] left-1/2 -z-10 h-[30rem] w-[56rem] max-w-full -translate-x-1/2 rounded-full bg-primary/15 blur-[140px]"
      />
      <Container className="flex flex-col gap-16 pt-6 pb-20 md:pt-8 md:pb-28">
        <h1 className="sr-only">{t('hero.title')}</h1>
        <Spotlight
          slides={slides}
          labels={{
            region: t('spotlight.region'),
            live: t('spotlight.live'),
            previous: t('spotlight.previous'),
            next: t('spotlight.next'),
            pause: t('spotlight.pause'),
            play: t('spotlight.play'),
            goTo: t('spotlight.goTo'),
            slideOf: t('spotlight.slideOf'),
            opensInNewTab: (await getTranslations('common'))('opensInNewTab'),
          }}
        />

        <div className="grid items-end gap-8 border-t border-line pt-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <p className="font-mono text-xs tracking-[0.18em] text-fg-subtle uppercase">
              Strativu Community
            </p>
            <p className="max-w-[22ch] text-[clamp(2rem,1.4rem+2vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.03em] text-balance">
              {t('hero.title')}
            </p>
          </div>
          <div className="flex flex-col items-start gap-5">
            <p className="max-w-[46ch] text-lg leading-relaxed text-fg-muted">{t('hero.lead')}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="inline-flex min-h-12 items-center rounded-xl bg-fg px-6 font-semibold text-canvas shadow-[inset_0_-2px_0_rgb(0_0_0/0.15)] transition-transform hover:-translate-y-px motion-reduce:hover:translate-y-0"
              >
                {t('hero.cta')}
              </Link>
              <span className="font-mono text-xs text-fg-subtle">{t('hero.ctaNote')}</span>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
