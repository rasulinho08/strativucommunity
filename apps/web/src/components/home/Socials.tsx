import { getLocale, getTranslations } from 'next-intl/server';
import { ChannelLogo } from '@/components/brand/ChannelLogo';
import { Logo } from '@/components/brand/Logo';
import { Container } from '@/components/ui/Container';
import { channels, type ChannelId } from '@/config/channels';
import { cn } from '@/lib/cn';
import { getSettings } from '@/lib/settings';
import { SharpTitle } from './SharpTitle';
import { StripeWipe } from './StripeWipe';

/** Logo tile colour on hover, one per channel. */
const TILE: Record<ChannelId, string> = {
  whatsapp: 'group-hover:bg-brand-whatsapp group-hover:text-night',
  linkedin: 'group-hover:bg-brand-linkedin group-hover:text-night-fg',
  instagram: 'group-hover:bg-brand-instagram group-hover:text-night-fg',
  x: 'group-hover:bg-fg group-hover:text-canvas',
};

/**
 * The official channels as four full-width rows, large enough to be the design. Counts and
 * notes come from the admin panel (Settings → Channels); links come from config/channels.ts.
 */
export async function Socials() {
  const [t, locale, settings] = await Promise.all([getTranslations(), getLocale(), getSettings()]);
  if (!settings.socials.enabled) return null;
  const meta = new Map(settings.socials.channels.map((c) => [c.key, c]));
  const shown = channels.filter((channel) => meta.get(channel.id)?.visible ?? true);
  if (!shown.length) return null;

  return (
    <section aria-labelledby="socials-title" className="relative">
      <StripeWipe />
      <div className="band">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-0 origin-right -translate-y-1/2 scale-125 opacity-[0.05] brightness-0 md:right-[2vw] md:scale-[2.7] dark:opacity-10 dark:brightness-200 dark:grayscale"
        >
          <Logo variant="mark" height={256} />
        </div>
        <Container className="relative flex flex-col gap-10 py-16 md:gap-14 md:py-24">
          <SharpTitle id="socials-title" className="home-heading max-w-[14ch]">
            {t('home.socials.title')}
          </SharpTitle>
          <ul className="border-b border-line">
            {shown.map((channel) => {
              const m = meta.get(channel.id);
              const note =
                (locale === 'en' ? m?.noteEn : m?.noteAz) ||
                t(`channels.${channel.id}.description`);
              return (
                <li key={channel.id} className="border-t border-line">
                  <a
                    href={channel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-1 py-6 md:grid-cols-[auto_minmax(0,1.2fr)_minmax(0,1fr)] md:gap-x-8 md:py-8"
                  >
                    <span
                      className={cn(
                        'flex size-14 items-center justify-center rounded-2xl bg-surface-3 transition-[background-color,color,rotate] duration-300 group-hover:-rotate-6 md:size-20 motion-reduce:group-hover:rotate-0',
                        TILE[channel.id],
                      )}
                    >
                      <ChannelLogo id={channel.id} className="size-7 md:size-9" />
                    </span>
                    <h3 className="text-[clamp(1.6rem,1rem+2.6vw,3.25rem)] leading-tight font-semibold tracking-[-0.04em]">
                      {t(`channels.${channel.id}.name`)}
                    </h3>
                    <p className="col-start-2 text-fg-muted md:col-start-3 md:text-lg">
                      {m?.count ? (
                        <span className="font-semibold text-fg">
                          {m.count}{' '}
                          {t(
                            channel.id === 'whatsapp' || channel.id === 'linkedin'
                              ? 'home.socials.members'
                              : 'home.socials.followers',
                          )}
                          .{' '}
                        </span>
                      ) : null}
                      {note}
                    </p>
                    <span className="sr-only">{t('common.opensInNewTab')}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </Container>
      </div>
      <StripeWipe closing />
    </section>
  );
}
