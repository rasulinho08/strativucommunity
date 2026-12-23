import { useTranslations } from 'next-intl';
import { ChannelLogo } from '@/components/brand/ChannelLogo';
import { Logo } from '@/components/brand/Logo';
import { NewsletterForm } from '@/components/newsletter/NewsletterForm';
import { Container } from '@/components/ui/Container';
import { channels, CONTACT_EMAIL, STRATIVU_URL } from '@/config/channels';
import { Link } from '@/i18n/navigation';

const linkClass =
  'inline-flex min-h-8 min-w-6 items-center text-fg-muted transition-colors hover:text-fg underline-offset-4 hover:underline';

/**
 * Footer laid out like strativu.com's: newsletter, brand, page / legal / contact columns, and
 * the giant faded wordmark scrolling underneath.
 */
export function SiteFooter() {
  const t = useTranslations();
  const year = new Date().getFullYear();

  const pages = [
    { href: '/events', label: t('header.events') },
    { href: '/mentorship', label: t('header.mentorship') },
    { href: '/members', label: t('header.members') },
    { href: '/blog', label: t('footer.blog') },
    { href: '/leaderboard', label: t('leaderboard.eyebrow') },
    { href: '/signup', label: t('header.join') },
  ];
  const about = [
    { href: '/about', label: t('footer.aboutUs') },
    { href: '/code-of-conduct', label: t('footer.conduct') },
    { href: '/contact', label: t('footer.contact') },
    { href: '/mentors/apply', label: t('footer.becomeMentor') },
  ];
  const legal = [
    { href: '/privacy', label: t('legal.nav.privacy') },
    { href: '/terms', label: t('legal.nav.terms') },
    { href: '/cookies', label: t('legal.nav.cookies') },
  ];

  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line bg-canvas-2">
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
            <div className="flex flex-col items-start gap-2">
              <Link href="/" aria-label={t('common.logoHomeLabel')} className="rounded-md">
                <Logo height={40} />
              </Link>
              <a
                href={STRATIVU_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-8 items-center gap-1.5 text-sm text-fg-subtle transition-colors hover:text-fg"
              >
                <Logo variant="strativu" height={14} />
                {t('header.byStrativu')} ↗
                <span className="sr-only">{t('common.opensInNewTab')}</span>
              </a>
            </div>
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

          <nav aria-labelledby="footer-about">
            <h2 id="footer-about" className="eyebrow mb-4 text-fg-subtle">
              {t('footer.aboutHeading')}
            </h2>
            <ul className="flex flex-col gap-1.5">
              {about.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className={`${linkClass} wrap-anywhere`}>
                  {CONTACT_EMAIL}
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-6 text-sm text-fg-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer.copyright', { year })}</p>
          <p className="flex items-center gap-3">
            <span className="font-mono text-xs tracking-wide">{t('footer.tagline')}</span>
            <span aria-hidden="true">·</span>
            <a
              href={STRATIVU_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-fg-muted hover:text-fg"
            >
              {t('footer.byStrativu')} ↗
              <span className="sr-only"> {t('common.opensInNewTab')}</span>
            </a>
          </p>
        </div>
      </Container>

      {/* Decorative: the wordmark, huge and faded, sliding slowly (static with reduced motion). */}
      <div
        aria-hidden="true"
        className="relative -mt-2 select-none [mask-image:linear-gradient(to_bottom,black_20%,transparent)]"
      >
        <div className="wordmark-track flex w-max">
          {[0, 1].map((copy) => (
            <p
              key={copy}
              className="shrink-0 pr-[0.35em] text-[clamp(5rem,15vw,15rem)] leading-[0.9] font-semibold tracking-[-0.05em] whitespace-nowrap text-fg/[0.06]"
            >
              {t('footer.wordmark')} <span className="text-primary/20">✦</span>{' '}
              {t('footer.wordmark')} <span className="text-primary/20">✦</span>
            </p>
          ))}
        </div>
      </div>
    </footer>
  );
}
