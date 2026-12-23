import type { EventList, SpotlightItem } from '@strativu/shared';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { channels } from '@/config/channels';
import type { Locale } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { getSettings } from '@/lib/settings';
import { CommandPalette, type PaletteItem } from './CommandPalette';

/** The working command bar: spotlight posters, upcoming events, channels and pages. */
export async function HomePalette() {
  const [t, tc, locale, format, settings, live, events] = await Promise.all([
    getTranslations('home'),
    getTranslations('common'),
    getLocale() as Promise<Locale>,
    getFormatter(),
    getSettings(),
    publicApi<SpotlightItem[]>('/spotlight', 60),
    publicApi<EventList>('/events?when=upcoming', 300),
  ]);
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

  return (
    <section aria-labelledby="palette-title" data-scene="mark" className="relative">
      <Container className="flex flex-col gap-10 py-24 md:py-32">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-6">
          <h2 id="palette-title" className="home-heading">
            {t('palette.title')}
          </h2>
          <div data-scene-anchor aria-hidden="true" className="size-20 shrink-0 md:size-32" />
        </div>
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
      </Container>
    </section>
  );
}
