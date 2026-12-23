import type { SpotlightItem } from '@strativu/shared';
import { getLocale, getTranslations } from 'next-intl/server';
import { Logo } from '@/components/brand/Logo';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { getSettings } from '@/lib/settings';

const BAKU_MS = 4 * 3_600_000;

/** Days until 1 January in Baku, and whether the New Year look is on (only when an admin turns the theme on). */
function newYearInfo(themeOn: boolean) {
  const baku = new Date(Date.now() + BAKU_MS);
  const y = baku.getUTCFullYear();
  const m = baku.getUTCMonth();
  const d = baku.getUTCDate();
  const target = Date.UTC(m === 0 ? y : y + 1, 0, 1);
  const today = Date.UTC(y, m, d);
  const days = Math.round((target - today) / 86_400_000);
  return { on: themeOn, days: m === 0 ? 0 : days, year: m === 0 ? y : y + 1 };
}

/** Deterministic snow so server and client markup match. */
const FLAKES = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 41) % 100,
  size: 2 + ((i * 7) % 4),
  delay: -((i * 1.9) % 14),
  duration: 10 + ((i * 3) % 10),
  drift: ((i % 5) - 2) * 18,
}));

/**
 * Home hero: the promise on the left, the community mark in 3D on the right (drawn by
 * SceneStage over the anchor; the flat logo shows until it is ready). While a campaign is live
 * it takes this place and the 3D mark waits for the next section.
 */
export async function HomeHero({ campaign }: { campaign?: React.ReactNode }) {
  const [t, locale, settings, live] = await Promise.all([
    getTranslations('home'),
    getLocale() as Promise<Locale>,
    getSettings(),
    publicApi<SpotlightItem[]>('/spotlight', 60),
  ]);
  const ny = newYearInfo(settings.seasonal.theme === 'new_year');
  const lead = live?.[0];
  const pick = (v: { az: string; en: string }) => v[locale] || v.az;

  const pill = lead
    ? {
        href: lead.href || '/events',
        text: pick(lead.title),
        badge: pick(lead.kicker) || t('palette.new'),
      }
    : ny.on
      ? {
          href: '/events',
          text:
            ny.days > 0
              ? t('heroNY.countdown', { days: ny.days })
              : t('heroNY.happy', { year: ny.year }),
          badge: String(ny.year),
        }
      : { href: '/mentorship', text: t('palette.pages.mentorship'), badge: t('palette.new') };

  if (campaign) return <div data-scene="none">{campaign}</div>;

  return (
    <section
      aria-labelledby="hero-title"
      data-scene="hero"
      className="relative overflow-x-clip lg:min-h-[calc(100svh-5rem)]"
    >
      {/* Snow */}
      {ny.on && settings.seasonal.snow ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          {FLAKES.map((f, i) => (
            <span
              key={i}
              className="seasonal-flake absolute top-0 rounded-full bg-white/80"
              style={
                {
                  left: `${f.left}%`,
                  width: f.size,
                  height: f.size,
                  animationDelay: `${f.delay}s`,
                  animationDuration: `${f.duration}s`,
                  '--drift': `${f.drift}px`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      ) : null}

      <Container className="grid items-center gap-6 pt-6 pb-20 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-10 lg:pt-0 lg:pb-16">
        <div className="flex flex-col items-start gap-7 lg:gap-8">
          <h1
            id="hero-title"
            className="max-w-[15ch] text-[clamp(2.9rem,min(1.3rem+5vw,12svh),5.75rem)] leading-[0.98] font-semibold tracking-[-0.05em] text-balance"
          >
            {t('heroNY.title')}
          </h1>
          <p className="max-w-[46ch] text-lg leading-relaxed text-fg-muted md:text-xl">
            {t('hero.lead')}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/signup" data-scene-lit className="home-cta">
              {t('hero.cta')}
            </Link>
            <Link href="/mentorship" className="home-cta-quiet">
              {t('heroNY.secondary')}
            </Link>
          </div>
          <Link
            href={pill.href}
            className="group inline-flex min-h-11 items-center gap-3 text-fg-muted transition-colors hover:text-fg"
          >
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-sm font-medium text-on-primary">
              {pill.badge}
            </span>
            <span className="underline-offset-4 group-hover:underline">{pill.text}</span>
          </Link>
        </div>
        <div
          data-scene-anchor
          className="order-first mx-auto flex aspect-square w-[min(58vw,32svh)] items-center justify-center lg:order-none lg:w-full lg:max-w-[38rem]"
        >
          <Logo variant="mark" height={256} priority className="scene-still" />
        </div>
      </Container>
    </section>
  );
}
