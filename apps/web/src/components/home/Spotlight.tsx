'use client';

import type { SpotlightTone } from '@strativu/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { usePrefersReducedMotion } from '@/lib/use-reduced-motion';

export interface SpotlightSlide {
  id: string;
  kicker: string;
  title: string;
  body: string;
  cta: string;
  href: string;
  image: string | null;
  tone: SpotlightTone;
}

export interface SpotlightLabels {
  region: string;
  live: string;
  previous: string;
  next: string;
  pause: string;
  play: string;
  goTo: string;
  slideOf: string;
  opensInNewTab: string;
}

const DURATION_MS = 7000;

const GLOW: Record<SpotlightTone, string> = {
  blue: 'bg-tone-blue',
  violet: 'bg-tone-violet',
  amber: 'bg-tone-amber',
  rose: 'bg-tone-rose',
  emerald: 'bg-tone-emerald',
};
const ART: Record<SpotlightTone, string> = {
  blue: 'from-tone-blue/70 via-tone-violet/30',
  violet: 'from-tone-violet/70 via-tone-rose/25',
  amber: 'from-tone-amber/70 via-tone-rose/25',
  rose: 'from-tone-rose/70 via-tone-violet/25',
  emerald: 'from-tone-emerald/70 via-tone-blue/25',
};

const isExternal = (href: string) => href.startsWith('https://');

/**
 * "What's on now": big posters that take over the top of the home page, as a marketing
 * stage. Autoplays (7 s per slide) with visible progress, pauses on hover/focus and has a
 * pause button (WCAG 2.2.2); visitors who reduce motion get no autoplay.
 */
export function Spotlight({
  slides,
  labels,
}: {
  slides: SpotlightSlide[];
  labels: SpotlightLabels;
}) {
  const reduceMotion = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const count = slides.length;
  const autoplay = count > 1 && !reduceMotion && !userPaused && !hover;

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    if (!autoplay) return;
    timer.current = setTimeout(() => go(index + 1), DURATION_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [autoplay, index, go]);

  const slide = slides[index];
  if (!slide) return null;

  const cta = slide.href ? (
    isExternal(slide.href) ? (
      <a href={slide.href} target="_blank" rel="noopener noreferrer" className={ctaClass}>
        {slide.cta}
        <span aria-hidden="true">↗</span>
        <span className="sr-only"> {labels.opensInNewTab}</span>
      </a>
    ) : (
      <Link href={slide.href} className={ctaClass}>
        {slide.cta}
        <span aria-hidden="true">→</span>
      </Link>
    )
  ) : null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={labels.region}
      className={cn('flex flex-col gap-4', !autoplay && 'spot-paused')}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocusCapture={() => setHover(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHover(false);
      }}
    >
      <div
        role="group"
        aria-roledescription="slide"
        aria-label={labels.slideOf
          .replace('{current}', String(index + 1))
          .replace('{total}', String(count))}
        className="relative isolate overflow-hidden rounded-[2rem] border border-line bg-surface"
      >
        {/* Ambient light: the poster itself, blurred, or the slide's tone. */}
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          {slide.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={slide.image}
              src={slide.image}
              alt=""
              referrerPolicy="no-referrer"
              className="size-full scale-125 object-cover opacity-60 blur-3xl saturate-150 transition-opacity duration-700"
            />
          ) : (
            <div
              className={cn(
                'absolute top-1/2 right-[-10%] size-[42rem] -translate-y-1/2 rounded-full opacity-40 blur-[120px]',
                GLOW[slide.tone],
              )}
            />
          )}
          <div className="absolute inset-0 bg-linear-to-b from-canvas/40 via-canvas/75 to-canvas lg:bg-linear-to-r lg:from-canvas lg:via-canvas/85 lg:to-canvas/30" />
          <div className="absolute inset-0 [background-image:radial-gradient(var(--color-line)_1px,transparent_1px)] [background-size:22px_22px] opacity-40 [mask-image:linear-gradient(to_right,black,transparent_60%)]" />
        </div>

        <div className="grid items-center gap-8 p-6 sm:min-h-[min(78vh,44rem)] sm:gap-10 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 lg:p-16">
          <div
            key={slide.id}
            className="spot-in order-2 flex flex-col items-start gap-6 lg:order-1"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-canvas/60 px-3 py-1.5 font-mono text-[0.75rem] tracking-[0.16em] text-fg uppercase backdrop-blur">
              <span aria-hidden="true" className="relative flex size-2">
                <span className="absolute inset-0 animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
                <span className="relative size-2 rounded-full bg-success" />
              </span>
              {slide.kicker || labels.live}
            </span>
            <h2 className="max-w-[14ch] text-[clamp(2.5rem,1.4rem+4.4vw,5.5rem)] leading-[0.98] font-semibold tracking-[-0.04em] text-balance">
              {slide.title}
            </h2>
            {slide.body ? (
              <p className="max-w-[44ch] text-lg leading-relaxed text-fg-muted">{slide.body}</p>
            ) : null}
            {cta}
          </div>

          <div
            key={`${slide.id}-art`}
            className={cn(
              'spot-in order-1 justify-center lg:order-2',
              slide.image ? 'flex' : 'hidden sm:flex',
            )}
          >
            {slide.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={slide.image}
                alt=""
                referrerPolicy="no-referrer"
                className="max-h-[42vh] w-auto sm:max-h-[min(58vh,34rem)] max-w-full rounded-2xl object-contain shadow-[0_40px_120px_-30px_rgb(0_0_0/0.7)] ring-1 ring-line-strong lg:rotate-[1.5deg]"
              />
            ) : (
              <div
                aria-hidden="true"
                className={cn(
                  'relative hidden aspect-[4/5] w-full max-w-sm flex-col sm:flex justify-end overflow-hidden rounded-2xl bg-linear-to-br to-surface-2 p-8 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.7)] ring-1 ring-line-strong lg:rotate-[1.5deg]',
                  ART[slide.tone],
                )}
              >
                <div className="absolute inset-0 [background-image:linear-gradient(to_right,rgb(255_255_255/0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:40px_40px]" />
                <span className="relative font-mono text-xs tracking-[0.2em] text-fg/80 uppercase">
                  Strativu Community
                </span>
                <span className="relative mt-3 text-4xl leading-none font-semibold tracking-[-0.03em] text-fg">
                  {slide.kicker || labels.live}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {count > 1 ? (
        <div className="flex items-center gap-3">
          <ol
            className="grid flex-1 gap-2"
            style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
          >
            {slides.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === index ? 'true' : undefined}
                  className="group flex min-h-11 w-full flex-col justify-center gap-2 text-left"
                >
                  <span className="relative block h-[3px] w-full overflow-hidden rounded-full bg-line-strong">
                    {i < index ? <span className="absolute inset-0 bg-fg" /> : null}
                    {i === index ? (
                      <span
                        key={`${s.id}-${index}`}
                        className={cn(
                          'absolute inset-0 bg-fg',
                          count > 1 && !reduceMotion ? 'spot-progress' : '',
                        )}
                        style={{ ['--spot-duration' as string]: `${DURATION_MS}ms` }}
                      />
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      'hidden truncate text-sm transition-colors sm:block',
                      i === index ? 'text-fg' : 'text-fg-subtle group-hover:text-fg-muted',
                    )}
                  >
                    <span className="sr-only">{labels.goTo} </span>
                    {s.title}
                  </span>
                  <span className="sr-only sm:hidden">
                    {labels.goTo} {s.title}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div className="flex shrink-0 items-center gap-1">
            <IconButton label={labels.previous} onClick={() => go(index - 1)}>
              <path d="M10 4l-4 4 4 4" />
            </IconButton>
            {reduceMotion ? null : (
              <IconButton
                label={userPaused ? labels.play : labels.pause}
                onClick={() => setUserPaused(!userPaused)}
              >
                {userPaused ? <path d="M5 3.5v9l7-4.5z" /> : <path d="M5.5 3.5v9M10.5 3.5v9" />}
              </IconButton>
            )}
            <IconButton label={labels.next} onClick={() => go(index + 1)}>
              <path d="M6 4l4 4-4 4" />
            </IconButton>
          </div>
        </div>
      ) : null}
    </section>
  );
}

const ctaClass =
  'inline-flex min-h-12 items-center gap-2 rounded-xl bg-fg px-6 font-semibold text-canvas shadow-[inset_0_-2px_0_rgb(0_0_0/0.15),0_10px_40px_-12px_var(--color-fg)] transition-transform hover:-translate-y-px motion-reduce:hover:translate-y-0';

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-full border border-line-strong bg-surface/70 text-fg-muted transition-colors hover:border-fg/40 hover:text-fg"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
      <span className="sr-only">{label}</span>
    </button>
  );
}
