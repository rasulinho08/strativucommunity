import { STORY_SCENE_KEYS } from '@strativu/shared';
import { getTranslations } from 'next-intl/server';
import { ScrollStory } from '@/components/story/ScrollStory';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import { getSettings } from '@/lib/settings';

/**
 * The home page's dark opening (in both themes, as on raycast.com): a centred promise, one
 * clear action, a glowing link to what's new, then the four-scene scroll story.
 */
export async function NightHero() {
  const [t, settings] = await Promise.all([getTranslations('home'), getSettings()]);
  const steps = STORY_SCENE_KEYS.map((key) => ({
    key,
    eyebrow: t(`path.${key}.title`),
    title: t(`story.${key}`),
    body: t(`path.${key}.body`),
  }));

  return (
    <div
      data-night
      className="relative -mt-[5.5rem] overflow-clip bg-night pt-[5.5rem] text-night-fg sm:-mt-24 sm:pt-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [background-image:linear-gradient(to_right,var(--color-night-line)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-night-line)_1px,transparent_1px)] [background-size:72px_72px] opacity-40 [mask-image:radial-gradient(70%_55%_at_50%_0%,black,transparent)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-18rem] left-1/2 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-night-glow/20 blur-[140px]"
      />

      <section aria-labelledby="hero-title" className="relative">
        <Container className="flex flex-col items-center gap-7 pt-20 pb-24 text-center md:pt-28 md:pb-32">
          <h1
            id="hero-title"
            className="max-w-[16ch] text-[clamp(2.5rem,1.6rem+3.2vw,4.25rem)] leading-[1.05] font-semibold tracking-[-0.03em] text-balance"
          >
            {t('hero.title')}
          </h1>
          <p className="max-w-[46ch] text-lg leading-relaxed text-night-muted">{t('hero.lead')}</p>
          <div className="flex flex-col items-center gap-3">
            <Link
              href="/signup"
              className="inline-flex min-h-12 items-center rounded-full bg-night-fg px-7 font-semibold text-night shadow-[inset_0_-2px_0_rgb(0_0_0/0.12),0_8px_30px_-8px_rgb(242_245_250/0.35)] transition-transform hover:-translate-y-px focus-visible:outline-night-glow motion-reduce:hover:translate-y-0"
            >
              {t('hero.cta')}
            </Link>
            <p className="font-mono text-xs text-night-muted">{t('hero.ctaNote')}</p>
          </div>

          <Link
            href="/mentorship"
            className="group relative mt-6 inline-flex items-center gap-3 overflow-hidden rounded-2xl border border-night-line bg-night-2/80 py-3 pr-5 pl-3 text-left shadow-[0_0_60px_-12px_rgb(79_143_247/0.55)] backdrop-blur transition-colors hover:border-night-glow/60"
          >
            <span
              aria-hidden="true"
              className="absolute top-0 left-0 h-px w-1/3 bg-gradient-to-r from-transparent via-night-glow to-transparent light-streak"
            />
            <span
              className="flex size-10 items-center justify-center rounded-xl border border-night-line bg-night-3 text-lg"
              aria-hidden="true"
            >
              ✦
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-semibold text-night-fg">{t('hero.announceTitle')}</span>
              <span className="text-sm text-night-muted">
                {t('hero.announceBody')}{' '}
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform group-hover:translate-x-0.5"
                >
                  ↗
                </span>
              </span>
            </span>
          </Link>
        </Container>
      </section>

      {settings.story.enabled ? (
        <section aria-labelledby="story-title" className="relative border-t border-night-line/70">
          <Container className="flex flex-col gap-6 pt-20 pb-10 md:pt-28">
            <p className="font-mono text-xs tracking-[0.18em] text-night-glow uppercase">
              {t('story.eyebrow')}
            </p>
            <h2
              id="story-title"
              className="max-w-[20ch] text-[clamp(1.875rem,1.4rem+1.6vw,3rem)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance"
            >
              {t('story.title')}
            </h2>
          </Container>
          <Container className="pb-24 md:pb-32">
            <ScrollStory steps={steps} scenes={settings.story.scenes} label={t('path.label')} />
          </Container>
        </section>
      ) : null}
    </div>
  );
}
