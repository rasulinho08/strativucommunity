import type { SpotlightItem } from '@strativu/shared';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { SpotlightShowcase } from './SpotlightShowcase';

/**
 * The campaign first screen: when spotlight posters with an image are live (Admin → Spotlight),
 * this replaces the home hero; otherwise it returns null and the usual hero shows. When the
 * end date passes the API stops returning the posters, so the hero comes back on its own.
 */
export async function getShowcase() {
  const live = await publicApi<SpotlightItem[]>('/spotlight', 60);
  // Older API responses have no images list; fall back to the single image.
  const imagesOf = (s: SpotlightItem) => (s.images?.length ? s.images : s.image ? [s.image] : []);
  const posters = (live ?? []).filter((s) => imagesOf(s).length > 0);
  const lead = posters[0];
  if (!lead) return null;

  const [t, tc, locale, format] = await Promise.all([
    getTranslations('home.showcase'),
    getTranslations('common'),
    getLocale() as Promise<Locale>,
    getFormatter(),
  ]);
  const pick = (v: { az: string; en: string }) => v[locale] || v.az;

  const ends = posters
    .map((s) => s.endsAt)
    .filter((v): v is string => Boolean(v))
    .sort()[0];
  const endsAt = lead.endsAt ?? ends ?? null;

  return (
    <SpotlightShowcase
      slides={posters.flatMap((s) =>
        imagesOf(s).map((image, i) => ({ id: `${s.id}-${i}`, image, alt: pick(s.title) })),
      )}
      kicker={pick(lead.kicker)}
      title={pick(lead.title)}
      body={pick(lead.body)}
      href={lead.href}
      cta={pick(lead.cta) || t('apply')}
      endsAt={endsAt}
      closesOn={
        endsAt
          ? t('closesOn', {
              date: `${format.dateTime(new Date(endsAt), {
                day: 'numeric',
                month: 'long',
                timeZone: 'Asia/Baku',
              })}, ${format.dateTime(new Date(endsAt), {
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23',
                timeZone: 'Asia/Baku',
              })}`,
            })
          : null
      }
      labels={{
        region: t('region'),
        join: t('join'),
        live: t('live'),
        more: t('more'),
        closesIn: t('closesIn'),
        days: t('days'),
        hours: t('hours'),
        minutes: t('minutes'),
        seconds: t('seconds'),
        prev: t('prev'),
        next: t('next'),
        pause: t('pause'),
        play: t('play'),
        slide: t.raw('slide') as string,
        opensInNewTab: tc('opensInNewTab'),
      }}
    />
  );
}
