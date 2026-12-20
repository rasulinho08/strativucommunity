import { getLocale, getTranslations } from 'next-intl/server';
import { ChannelLogo } from '@/components/brand/ChannelLogo';
import { Container } from '@/components/ui/Container';
import { channels, type ChannelId } from '@/config/channels';
import { cn } from '@/lib/cn';
import { getSettings } from '@/lib/settings';

const GLOW: Record<ChannelId, string> = {
  whatsapp: 'bg-brand-whatsapp',
  linkedin: 'bg-brand-linkedin',
  instagram: 'bg-brand-instagram',
  x: 'bg-brand-x',
};
const RING: Record<ChannelId, string> = {
  whatsapp: 'group-hover:ring-brand-whatsapp/50',
  linkedin: 'group-hover:ring-brand-linkedin/50',
  instagram: 'group-hover:ring-brand-instagram/50',
  x: 'group-hover:ring-brand-x/50',
};

/**
 * "Stay in the loop", as on raycast.com: one card per official channel with a glowing logo,
 * the audience size and a line about what happens there. Counts and notes come from the
 * admin panel (Settings → Channels); links come from config/channels.ts.
 */
export async function Socials() {
  const [t, locale, settings] = await Promise.all([getTranslations(), getLocale(), getSettings()]);
  if (!settings.socials.enabled) return null;
  const meta = new Map(settings.socials.channels.map((c) => [c.key, c]));
  const shown = channels.filter((channel) => meta.get(channel.id)?.visible ?? true);
  if (!shown.length) return null;

  return (
    <section aria-labelledby="socials-title" className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 -z-10 h-[24rem] w-[60rem] max-w-full -translate-x-1/2 rounded-full bg-primary/10 blur-[140px]"
      />
      <Container className="flex flex-col gap-12 py-24 md:py-28">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="font-mono text-xs tracking-[0.18em] text-fg-subtle uppercase">
            {t('home.socials.eyebrow')}
          </p>
          <h2
            id="socials-title"
            className="max-w-[18ch] text-[clamp(2rem,1.4rem+2vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.03em] text-balance"
          >
            {t('home.socials.title')}
          </h2>
          <p className="max-w-[48ch] text-lg text-fg-muted">{t('home.socials.lead')}</p>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {shown.map((channel) => {
            const m = meta.get(channel.id);
            const note =
              (locale === 'en' ? m?.noteEn : m?.noteAz) || t(`channels.${channel.id}.description`);
            return (
              <li key={channel.id}>
                <a
                  href={channel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface/60 transition-colors hover:border-line-strong"
                >
                  <div className="relative flex h-44 items-center justify-center overflow-hidden border-b border-line">
                    <div
                      aria-hidden="true"
                      className={cn(
                        'absolute top-1/2 left-1/2 size-48 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30 blur-3xl transition-all duration-500 group-hover:scale-125 group-hover:opacity-55',
                        GLOW[channel.id],
                      )}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 [background-image:radial-gradient(var(--color-line-strong)_1px,transparent_1px)] [background-size:16px_16px] [mask-image:radial-gradient(circle_at_center,black,transparent_70%)] opacity-60"
                    />
                    <span
                      className={cn(
                        'relative flex size-20 items-center justify-center rounded-[1.4rem] border border-line-strong bg-canvas/80 shadow-[0_20px_60px_-20px_rgb(0_0_0/0.8)] ring-4 ring-transparent backdrop-blur transition-all duration-300 group-hover:-translate-y-1 motion-reduce:group-hover:translate-y-0',
                        RING[channel.id],
                      )}
                    >
                      <ChannelLogo id={channel.id} className="size-9 text-fg" />
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-6">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-semibold">{t(`channels.${channel.id}.name`)}</h3>
                      <span
                        aria-hidden="true"
                        className="text-fg-subtle transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      >
                        ↗
                      </span>
                    </div>
                    {m?.count ? (
                      <p className="text-sm text-fg-muted">
                        <span className="font-semibold text-fg">{m.count}</span>{' '}
                        {t(
                          channel.id === 'whatsapp' || channel.id === 'linkedin'
                            ? 'home.socials.members'
                            : 'home.socials.followers',
                        )}
                      </p>
                    ) : null}
                    <p className="text-sm text-fg-muted">{note}</p>
                  </div>
                  <span className="sr-only">{t('common.opensInNewTab')}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
