import { useTranslations } from 'next-intl';
import { ChannelLogo } from '@/components/brand/ChannelLogo';
import { Logo } from '@/components/brand/Logo';
import { NewsletterForm } from '@/components/newsletter/NewsletterForm';
import { Container } from '@/components/ui/Container';
import { channels, CONTACT_EMAIL } from '@/config/channels';
import { Link } from '@/i18n/navigation';

const linkClass =
  'inline-flex min-h-8 min-w-6 items-center text-fg-muted transition-colors hover:text-fg underline-offset-4 hover:underline';

/** Footer laid out like strativu.com's: brand, page / legal / contact columns, newsletter. */
export function SiteFooter() {
  const t = useTranslations();
  const year = new Date().getFullYear();

  const pages = [
    { href: '/', label: t('footer.home') },
    { href: '/blog', label: t('footer.blog') },
    { href: '/events', label: t('header.events') },
    { href: '/mentors', label: t('header.mentors') },
    { href: '/leaderboard', label: t('leaderboard.eyebrow') },
    { href: '/signup', label: t('header.join') },
    { href: '/login', label: t('header.login') },
  ];
  const legal = [
    { href: '/privacy', label: t('legal.nav.privacy') },
    { href: '/terms', label: t('legal.nav.terms') },
    { href: '/cookies', label: t('legal.nav.cookies') },
  ];

  return (
    <footer className="mt-24 border-t border-line bg-canvas-2">
      <Container className="flex flex-col gap-14 pt-14 pb-8 md:pt-20">
        {/* Newsletter */}
        <section
          aria-labelledby="footer-newsletter"
          className="grid gap-8 rounded-panel border border-line bg-surface p-6 shadow-1 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-16"
        >
          <div className="flex flex-col gap-3">
            <p className="eyebrow">{t('newsletter.eyebrow')}</p>
            <h2
              id="footer-newsletter"
              className="font-display text-heading text-balance sm:text-[1.75rem] sm:leading-tight"
            >
              {t('newsletter.title')}
            </h2>
            <p className="text-fg-muted">{t('newsletter.lead')}</p>
          </div>
          <NewsletterForm source="footer" />
        </section>

        <div className="grid gap-12 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))] md:gap-10">
          <div className="flex max-w-sm flex-col items-start gap-5">
            <Link href="/" aria-label={t('common.logoHomeLabel')} className="rounded-md">
              <Logo height={32} />
            </Link>
            <p className="text-fg-muted">{t('footer.about')}</p>
            <ul className="flex flex-wrap gap-2" aria-label={t('footer.channelsHeading')}>
              {channels.map((channel) => (
                <li key={channel.id}>
                  <a
                    href={channel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={t(`channels.${channel.id}.name`)}
                    className="flex size-11 items-center justify-center rounded-full border border-line text-fg-muted transition-colors hover:border-primary hover:bg-primary hover:text-on-primary"
                  >
                    <ChannelLogo id={channel.id} className="size-5" />
                    <span className="sr-only">
                      {t(`channels.${channel.id}.name`)} {t('common.opensInNewTab')}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-labelledby="footer-pages">
            <h2 id="footer-pages" className="eyebrow mb-4 text-fg-subtle">
              {t('footer.navHeading')}
            </h2>
            <ul className="flex flex-col gap-1.5">
              {pages.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-legal">
            <h2 id="footer-legal" className="eyebrow mb-4 text-fg-subtle">
              {t('footer.legalHeading')}
            </h2>
            <ul className="flex flex-col gap-1.5">
              {legal.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="eyebrow mb-4 text-fg-subtle">{t('footer.contactHeading')}</h2>
            <ul className="flex flex-col gap-1.5">
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className={`${linkClass} wrap-anywhere`}>
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li>
                <a
                  href="https://strativu.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  strativu.com ↗<span className="sr-only"> {t('common.opensInNewTab')}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-6 text-sm text-fg-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer.copyright', { year })}</p>
          <p className="font-mono text-xs tracking-wide">{t('footer.tagline')}</p>
        </div>
      </Container>
    </footer>
  );
}
