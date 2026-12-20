import type { SpotlightItem } from '@strativu/shared';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { SpotlightShowcase } from './SpotlightShowcase';

/**
 * Live campaign at the very top of the home page: the spotlight posters (Admin → Spotlight)
 * cycle on their own beside a countdown to the earliest end date. It renders nothing when no
 * poster with an image is live, so once the campaign ends the home page is back to normal.
 */
export async function Showcase() {
  const live = await publicApi<SpotlightItem[]>('/spotlight', 60);
  const posters = (live ?? []).filter((s) => s.image);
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
      slides={posters.map((s) => ({ id: s.id, image: s.image as string, alt: pick(s.title) }))}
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
