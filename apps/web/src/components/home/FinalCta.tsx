import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';

/** Closing invitation: a small night band with one action, as at the end of raycast.com. */
export async function FinalCta() {
  const t = await getTranslations('home');
  return (
    <section aria-labelledby="cta-title" className="pb-24">
      <Container>
        <div className="relative overflow-hidden rounded-[1.75rem] bg-night px-6 py-16 text-center text-night-fg sm:px-12 md:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[-14rem] left-1/2 h-[24rem] w-[44rem] -translate-x-1/2 rounded-full bg-night-glow/25 blur-[120px]"
          />
          <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-5">
            <h2
              id="cta-title"
              className="text-[clamp(1.75rem,1.3rem+1.4vw,2.75rem)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance"
            >
              {t('cta.title')}
            </h2>
            <p className="text-night-muted">{t('cta.body')}</p>
            <Link
              href="/signup"
              className="mt-2 inline-flex min-h-12 items-center rounded-full bg-night-fg px-7 font-semibold text-night shadow-[inset_0_-2px_0_rgb(0_0_0/0.12)] transition-transform hover:-translate-y-px motion-reduce:hover:translate-y-0"
            >
              {t('cta.button')}
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
