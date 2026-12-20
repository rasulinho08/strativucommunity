'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useRouter } from '@/i18n/navigation';
import { buttonClasses } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { cn } from '@/lib/cn';

interface Slide {
  id: string;
  image: string;
  alt: string;
}

interface Labels {
  region: string;
  closesIn: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  prev: string;
  next: string;
  pause: string;
  play: string;
  /** "{n} / {total}" */
  slide: string;
  opensInNewTab: string;
}

const AUTOPLAY_MS = 4200;

/** Card positions in the fanned deck: front, then two peeking behind. */
const DECK = [
  'z-30 translate-x-0 rotate-0 scale-100 opacity-100',
  'z-20 translate-x-[9%] rotate-[4deg] scale-[0.93] opacity-70',
  'z-10 translate-x-[17%] rotate-[8deg] scale-[0.86] opacity-35',
];

const motionQuery = '(prefers-reduced-motion: reduce)';
const subscribeMotion = (fn: () => void) => {
  const q = window.matchMedia(motionQuery);
  q.addEventListener('change', fn);
  return () => q.removeEventListener('change', fn);
};
const useReducedMotion = () =>
  useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false,
  );

/** One tick per second; null on the server so the first render matches. */
const subscribeClock = (fn: () => void) => {
  const id = window.setInterval(fn, 1000);
  return () => window.clearInterval(id);
};
const useSecondClock = () =>
  useSyncExternalStore(
    subscribeClock,
    () => Math.floor(Date.now() / 1000) * 1000,
    () => null,
  );

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(s / 86_400),
    hours: Math.floor((s % 86_400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

/**
 * Poster deck that shuffles on its own (pausable, stops with reduced motion) next to the
 * campaign text, a live countdown and the apply button. When the countdown reaches zero the
 * page refreshes and the server stops sending the campaign.
 */
export function SpotlightShowcase({
  slides,
  kicker,
  title,
  body,
  href,
  cta,
  endsAt,
  closesOn,
  labels,
}: {
  slides: Slide[];
  kicker: string;
  title: string;
  body: string;
  href: string;
  cta: string;
  endsAt: string | null;
  closesOn: string | null;
  labels: Labels;
}) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const now = useSecondClock();
  const refreshed = useRef(false);
  const n = slides.length;
  const target = endsAt ? new Date(endsAt).getTime() : null;

  const left = target && now !== null ? target - now : null;
  useEffect(() => {
    if (left !== null && left <= 0 && !refreshed.current) {
      refreshed.current = true;
      router.refresh();
    }
  }, [left, router]);

  // Autoplay, unless paused, hovered, focused inside, or reduced motion.
  useEffect(() => {
    if (n < 2 || paused || hovered || reduced) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % n), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [n, paused, hovered, reduced]);

  if (left !== null && left <= 0) return null;

  const go = (i: number) => setIndex(((i % n) + n) % n);
  const parts = left !== null ? split(left) : null;
  const units = [
    ['days', labels.days],
    ['hours', labels.hours],
    ['minutes', labels.minutes],
    ['seconds', labels.seconds],
  ] as const;
  const external = href.startsWith('https://');
  const ctaClass = buttonClasses({ size: 'lg', className: 'w-full sm:w-auto' });

  return (
    <section
      aria-labelledby="showcase-title"
      className="relative isolate overflow-hidden border-b border-line"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(45%_60%_at_22%_45%,var(--color-primary-soft),transparent_70%)]"
      />
      <Container className="grid items-center gap-10 py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:gap-14 md:py-16">
        {/* Poster deck */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label={labels.region}
          className="mx-auto w-full max-w-[22rem] sm:max-w-[25rem]"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHovered(false);
          }}
        >
          <div className="relative aspect-[4/5] pr-[14%]">
            {slides.map((s, i) => {
              const pos = (i - index + n) % n;
              return (
                <div
                  key={s.id}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={labels.slide
                    .replace('{n}', String(i + 1))
                    .replace('{total}', String(n))}
                  aria-hidden={pos !== 0}
                  className={cn(
                    'absolute inset-y-0 left-0 w-[86%] origin-bottom-left overflow-hidden rounded-panel border border-line bg-surface shadow-3',
                    'transition-[transform,opacity] duration-700 ease-[cubic-bezier(.2,.7,.2,1)]',
                    DECK[pos] ?? 'z-0 translate-x-[17%] scale-[0.86] opacity-0',
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.image}
                    alt={pos === 0 ? s.alt : ''}
                    referrerPolicy="no-referrer"
                    loading={i < 2 ? 'eager' : 'lazy'}
                    className="size-full object-cover"
                  />
                </div>
              );
            })}
          </div>

          {n > 1 ? (
            <div className="mt-6 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => go(index - 1)}
                aria-label={labels.prev}
                className="inline-flex size-11 items-center justify-center rounded-full border border-line-strong text-fg hover:bg-surface-2"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12.5 4.5 7 10l5.5 5.5" />
                </svg>
              </button>
              <div className="flex items-center">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={labels.slide
                      .replace('{n}', String(i + 1))
                      .replace('{total}', String(n))}
                    aria-current={i === index ? 'true' : undefined}
                    className="group inline-flex size-6 items-center justify-center"
                  >
                    <span
                      className={cn(
                        'block h-1.5 rounded-full transition-[width,background-color] duration-300',
                        i === index ? 'w-5 bg-primary' : 'w-1.5 bg-field group-hover:bg-fg-muted',
                      )}
                    />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => go(index + 1)}
                aria-label={labels.next}
                className="inline-flex size-11 items-center justify-center rounded-full border border-line-strong text-fg hover:bg-surface-2"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M7.5 4.5 13 10l-5.5 5.5" />
                </svg>
              </button>
              {reduced ? null : (
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-pressed={paused}
                  aria-label={paused ? labels.play : labels.pause}
                  className="ml-1 inline-flex size-11 items-center justify-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className="size-4"
                    fill="currentColor"
                  >
                    {paused ? (
                      <path d="M6 4.5v11l9-5.5z" />
                    ) : (
                      <path d="M5.5 4h3v12h-3zM11.5 4h3v12h-3z" />
                    )}
                  </svg>
                </button>
              )}
            </div>
          ) : null}
        </div>

        {/* Text, countdown, apply */}
        <div className="flex flex-col items-start gap-6 text-left">
          {kicker ? <p className="text-sm font-semibold text-accent">{kicker}</p> : null}
          <h2
            id="showcase-title"
            className="font-display text-title leading-[1.02] font-semibold tracking-[-0.03em] text-balance text-fg"
          >
            {title}
          </h2>
          {body ? (
            <p className="max-w-[46ch] text-lead leading-relaxed text-fg-muted">{body}</p>
          ) : null}

          {target ? (
            <div className="w-full max-w-[30rem]">
              <p className="mb-3 text-sm font-medium text-fg-muted">{labels.closesIn}</p>
              <div role="timer" aria-live="off" className="grid grid-cols-4 gap-2 sm:gap-3">
                {units.map(([key, label]) => (
                  <div
                    key={key}
                    className="flex flex-col items-center rounded-control border border-line bg-surface px-2 py-3 shadow-1"
                  >
                    <span className="font-display text-[clamp(1.75rem,1.1rem+2.4vw,2.75rem)] leading-none font-semibold text-fg tabular-nums">
                      {parts ? String(parts[key]).padStart(2, '0') : '––'}
                    </span>
                    <span className="mt-1.5 text-xs text-fg-subtle">{label}</span>
                  </div>
                ))}
              </div>
              {closesOn ? <p className="mt-3 text-sm text-fg-subtle">{closesOn}</p> : null}
            </div>
          ) : null}

          {href ? (
            external ? (
              <a href={href} target="_blank" rel="noopener noreferrer" className={ctaClass}>
                {cta}
                <span className="sr-only"> ({labels.opensInNewTab})</span>
              </a>
            ) : (
              <Link href={href} className={ctaClass}>
                {cta}
              </Link>
            )
          ) : null}
        </div>
      </Container>
    </section>
  );
}
