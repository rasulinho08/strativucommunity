import { useTranslations } from 'next-intl';
import { ChannelLogo } from '@/components/brand/ChannelLogo';
import { Constellation } from '@/components/brand/Constellation';
import { Logo } from '@/components/brand/Logo';
import { Container } from '@/components/ui/Container';
import { channels, CONTACT_EMAIL } from '@/config/channels';
import { Link } from '@/i18n/navigation';

const linkClass =
  'inline-flex min-h-8 min-w-6 items-center text-fg-muted transition-colors hover:text-fg underline-offset-4 hover:underline';

export function SiteFooter() {
  const t = useTranslations();
  const year = new Date().getFullYear();

  return (
    // One continuous surface: no rules between its parts, spacing does the grouping.
    <footer className="relative mt-24 overflow-hidden bg-[radial-gradient(60%_80%_at_12%_100%,rgb(11_98_214/0.2),transparent_70%),linear-gradient(to_bottom,transparent,rgb(10_26_51/0.6))]">
      <Constellation className="absolute right-[18%] -bottom-24 hidden w-[34rem] opacity-30 lg:block" />
      <Container className="relative flex flex-col gap-14 pt-16 pb-8 md:pt-20">
        <div className="flex flex-col gap-12 lg:flex-row lg:justify-between lg:gap-16">
          <div className="flex max-w-md flex-col items-start gap-6">
            <Link href="/" aria-label={t('common.logoHomeLabel')} className="rounded-md">
              <Logo height={36} />
            </Link>
            <p className="text-lg text-balance text-fg-muted">{t('footer.about')}</p>
            <ul className="flex flex-wrap gap-3" aria-label={t('footer.channelsHeading')}>
              {channels.map((channel) => (
                <li key={channel.id}>
                  <a
                    href={channel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={t(`channels.${channel.id}.name`)}
                    className="flex size-12 items-center justify-center rounded-full bg-fg/5 text-fg transition-colors hover:bg-primary"
                  >
                    <ChannelLogo id={channel.id} className="size-[1.375rem]" />
                    <span className="sr-only">
                      {t(`channels.${channel.id}.name`)} {t('common.opensInNewTab')}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-10 sm:flex-row sm:flex-wrap sm:gap-x-20 lg:shrink-0 lg:gap-x-28">
            <nav aria-labelledby="footer-nav">
              <h2 id="footer-nav" className="mb-4 font-semibold">
                {t('footer.navHeading')}
              </h2>
              <ul className="flex flex-col gap-2">
                <li>
                  <Link href="/" className={linkClass}>
                    {t('footer.home')}
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className={linkClass}>
                    {t('footer.blog')}
                  </Link>
                </li>
                <li>
                  <Link href="/signup" className={linkClass}>
                    {t('header.join')}
                  </Link>
                </li>
                <li>
                  <Link href="/login" className={linkClass}>
                    {t('header.login')}
                  </Link>
                </li>
              </ul>
            </nav>

            <div>
              <h2 className="mb-4 font-semibold">{t('footer.contactHeading')}</h2>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex min-h-8 items-center wrap-anywhere text-accent underline decoration-1 underline-offset-4 hover:decoration-2"
              >
                {CONTACT_EMAIL}
              </a>
            </div>
          </div>
        </div>

        <p className="text-sm text-fg-muted">{t('footer.copyright', { year })}</p>
      </Container>
    </footer>
  );
}
