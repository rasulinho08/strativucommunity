import type { EventList, SpotlightItem } from '@strativu/shared';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { Logo } from '@/components/brand/Logo';
import { Container } from '@/components/ui/Container';
import { channels } from '@/config/channels';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { getSettings } from '@/lib/settings';
import { CommandPalette, type PaletteItem } from './CommandPalette';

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
 * Home hero: a static brand-blue glow, a floating glass Strativu mark, an announcement pill, one big line and one button, then a working
 * command bar that lists what's on: spotlight posters, upcoming events, channels and pages.
 */
export async function HomeHero({ campaign }: { campaign?: React.ReactNode }) {
  const [t, tc, locale, format, settings, live, events] = await Promise.all([
    getTranslations('home'),
    getTranslations('common'),
    getLocale() as Promise<Locale>,
    getFormatter(),
    getSettings(),
    publicApi<SpotlightItem[]>('/spotlight', 60),
    publicApi<EventList>('/events?when=upcoming', 300),
  ]);
  const ny = newYearInfo(settings.seasonal.theme === 'new_year');
  const lead = live?.[0];
  const pick = (v: { az: string; en: string }) => v[locale] || v.az;

  const items: PaletteItem[] = [
    ...(live ?? []).map((s) => ({
      id: `s-${s.id}`,
      group: 'active' as const,
      title: pick(s.title),
      subtitle: pick(s.kicker),
      kind: t('palette.kinds.poster'),
      href: s.href || '/events',
      body: pick(s.body),
      image: s.image,
      glyph: 'poster' as const,
    })),
    ...(events?.items ?? []).slice(0, 5).map((e) => {
      const when = format.dateTime(new Date(e.startsAt), {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Baku',
      });
      return {
        id: `e-${e.id}`,
        group: 'events' as const,
        title: e.title,
        subtitle: when,
        kind: pick(e.typeName),
        href: `/events/${e.slug}`,
        body: e.summary,
        image: e.coverImageUrl,
        meta: [when, e.location].filter(Boolean).join(' · '),
        glyph: 'event' as const,
      };
    }),
    {
      id: 'p-mentorship',
      group: 'active',
      title: t('palette.pages.mentorship'),
      subtitle: t('palette.pages.mentorshipHint'),
      kind: t('palette.kinds.program'),
      href: '/mentorship',
      body: t('palette.pages.mentorshipBody'),
      glyph: 'people',
    },
    ...channels.map((c) => ({
      id: `c-${c.id}`,
      group: 'channels' as const,
      title: t(`palette.channels.${c.id}`),
      subtitle: '',
      kind: t('palette.kinds.channel'),
      href: c.url,
      body:
        settings.socials.channels.find((x) => x.key === c.id)?.[
          locale === 'en' ? 'noteEn' : 'noteAz'
        ] || undefined,
      channel: c.id,
    })),
    ...(
      [
        ['events', '/events', 'event'],
        ['blog', '/blog', 'blog'],
        ['members', '/members', 'people'],
        ['leaderboard', '/leaderboard', 'trophy'],
        ['about', '/about', 'info'],
        ['signup', '/signup', 'join'],
      ] as const
    ).map(([key, href, glyph]) => ({
      id: `pg-${key}`,
      group: 'pages' as const,
      title: t(`palette.pages.${key}`),
      subtitle: '',
      kind: t('palette.kinds.page'),
      href,
      body: t(`palette.pages.${key}Body`),
      glyph,
    })),
  ];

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

  const palette = (
    <div className="mt-10 w-full text-left md:mt-16">
      <CommandPalette
        items={items}
        labels={{
          search: t('palette.search'),
          placeholder: t('palette.placeholder'),
          groups: {
            active: t('palette.groups.active'),
            events: t('palette.groups.events'),
            channels: t('palette.groups.channels'),
            pages: t('palette.groups.pages'),
          },
          empty: t('palette.empty'),
          open: t('palette.open'),
          actions: t('palette.actions'),
          footer: 'Strativu Community',
          opensInNewTab: tc('opensInNewTab'),
        }}
      />
    </div>
  );

  if (campaign) {
    return (
      <>
        {campaign}
        <section aria-label={t('palette.search')} className="relative isolate">
          <Container className="pb-24 md:pb-32">{palette}</Container>
        </section>
      </>
    );
  }

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      {/* Brand glow (static, no blur filter: cheap to paint) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[46rem] bg-[radial-gradient(42%_48%_at_50%_22%,color-mix(in_oklab,var(--color-primary)_32%,transparent),transparent_72%)]"
      />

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

      <Container className="flex flex-col items-center gap-8 pt-16 pb-24 text-center md:pt-24 md:pb-32">
        {/* Glass mark with the Strativu symbol */}
        <div aria-hidden="true" className="glass-float relative mb-2">
          <div className="absolute -inset-6 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-primary)_45%,transparent),transparent)]" />
          <div className="relative flex size-24 items-center justify-center rounded-[1.75rem] border border-white/15 bg-white/[0.06] shadow-[inset_0_1px_0_rgb(255_255_255/0.2),inset_0_-12px_24px_rgb(0_0_0/0.35),0_30px_60px_-20px_rgb(0_0_0/0.9)] sm:size-28">
            <Logo variant="mark" height={44} className="sm:h-[52px]" />
          </div>
        </div>

        {/* Announcement pill */}
        <Link
          href={pill.href}
          className="group relative inline-flex min-h-10 items-center gap-2 overflow-hidden rounded-full border border-white/10 bg-white/[0.04] py-1 pr-4 pl-1 text-sm text-fg-muted transition-colors hover:border-white/20 hover:text-fg"
        >
          <span
            aria-hidden="true"
            className="pill-streak absolute inset-y-0 left-0 w-1/4 bg-linear-to-r from-transparent via-white/15 to-transparent"
          />
          <span className="rounded-full bg-primary/20 px-2.5 py-1 font-mono text-xs text-accent">
            {pill.badge}
          </span>
          <span className="max-w-[60vw] truncate">{pill.text}</span>
          <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </Link>

        <h1
          id="hero-title"
          className="max-w-[16ch] bg-linear-to-b from-fg to-fg/55 bg-clip-text text-[clamp(2.75rem,1.2rem+6vw,5.75rem)] leading-[0.98] font-semibold tracking-[-0.045em] text-balance text-transparent"
        >
          {t('heroNY.title')}
        </h1>
        <p className="max-w-[52ch] text-lg leading-relaxed text-fg-muted md:text-xl">
          {t('hero.lead')}
        </p>

        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-linear-to-b from-fg to-fg/80 px-6 font-semibold text-canvas shadow-[inset_0_1px_0_rgb(255_255_255/0.6),inset_0_-2px_0_rgb(0_0_0/0.15),0_8px_30px_-8px_var(--color-fg)] transition-transform hover:-translate-y-px motion-reduce:hover:translate-y-0"
            >
              {t('hero.cta')}
            </Link>
            <Link
              href="/mentorship"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-6 font-semibold text-fg transition-colors hover:bg-white/[0.08]"
            >
              {t('heroNY.secondary')}
            </Link>
          </div>
          <p className="font-mono text-xs text-fg-subtle">{t('hero.ctaNote')}</p>
        </div>

        {palette}
      </Container>
    </section>
  );
}
