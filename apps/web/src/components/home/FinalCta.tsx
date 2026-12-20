import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';

/** Closing invitation: a glowing panel in the page's own colours, one action. */
export async function FinalCta() {
  const t = await getTranslations('home');
  return (
    <section aria-labelledby="cta-title" className="pb-8">
      <Container>
        <div className="relative isolate overflow-hidden rounded-[2rem] border border-line bg-surface px-6 py-20 text-center sm:px-12 md:py-24">
          <div
            aria-hidden="true"
            className="absolute bottom-[-16rem] left-1/2 -z-10 h-[28rem] w-[48rem] max-w-[140%] -translate-x-1/2 rounded-full bg-primary/30 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 [background-image:linear-gradient(to_right,var(--color-line)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-line)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(60%_70%_at_50%_100%,black,transparent)] opacity-60"
          />
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-5">
            <h2
              id="cta-title"
              className="text-[clamp(2rem,1.4rem+2vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.03em] text-balance"
            >
              {t('cta.title')}
            </h2>
            <p className="text-lg text-fg-muted">{t('cta.body')}</p>
            <Link
              href="/signup"
              className="mt-2 inline-flex min-h-12 items-center rounded-xl bg-fg px-7 font-semibold text-canvas shadow-[inset_0_-2px_0_rgb(0_0_0/0.15),0_10px_40px_-12px_var(--color-fg)] transition-transform hover:-translate-y-px motion-reduce:hover:translate-y-0"
            >
              {t('cta.button')}
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
