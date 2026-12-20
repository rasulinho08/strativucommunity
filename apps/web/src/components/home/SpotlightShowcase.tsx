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
  live: string;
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
  more: string;
  opensInNewTab: string;
}

const AUTOPLAY_MS = 4500;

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

/**
 * Where a card sits in the coverflow, by its distance from the front card.
 * Only transform and opacity change, so the browser composites instead of repainting.
 */
function cardStyle(offset: number, total: number): React.CSSProperties {
  const d = Math.abs(offset);
  if (d > 2 || (total < 3 && d > 1)) {
    return { transform: 'translateX(-50%) scale(0.6)', opacity: 0, zIndex: 0 };
  }
  const x = offset * 46;
  const rotate = -offset * 32;
  const scale = 1 - d * 0.14;
  return {
    transform: `translateX(calc(-50% + ${x}%)) translateZ(${-d * 140}px) rotateY(${rotate}deg) scale(${scale})`,
    opacity: d === 0 ? 1 : d === 1 ? 0.75 : 0.35,
    zIndex: 30 - d * 10,
  };
}

function Countdown({
  target,
  labels,
  closesOn,
}: {
  target: number;
  labels: Labels;
  closesOn: string | null;
}) {
  const router = useRouter();
  const now = useSecondClock();
  const refreshed = useRef(false);
  const left = now === null ? null : target - now;

  useEffect(() => {
    if (left !== null && left <= 0 && !refreshed.current) {
      refreshed.current = true;
      router.refresh();
    }
  }, [left, router]);

  const s = left === null ? null : Math.max(0, Math.floor(left / 1000));
  const parts =
    s === null
      ? null
      : [
          Math.floor(s / 86_400),
          Math.floor((s % 86_400) / 3600),
          Math.floor((s % 3600) / 60),
          s % 60,
        ];
  const names = [labels.days, labels.hours, labels.minutes, labels.seconds];

  return (
    <div className="w-full max-w-[34rem]">
      <p className="mb-3 text-sm font-medium text-fg-muted">{labels.closesIn}</p>
      <div role="timer" aria-live="off" className="flex items-start gap-1.5 sm:gap-3">
        {names.map((name, i) => (
          <div key={name} className="flex items-start gap-1.5 sm:gap-3">
            {i > 0 ? (
              <span
                aria-hidden="true"
                className="pt-2 font-display text-3xl font-semibold text-fg-subtle sm:pt-3 sm:text-4xl"
              >
                :
              </span>
            ) : null}
            <div className="flex flex-col items-center">
              <span className="flex min-w-[2.6ch] justify-center rounded-control border border-white/10 bg-white/[0.04] px-2 py-2 font-display text-[clamp(2rem,1.2rem+3vw,3.5rem)] leading-none font-semibold text-fg tabular-nums shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] sm:px-3 sm:py-3">
                {parts ? String(parts[i]).padStart(2, '0') : '––'}
              </span>
              <span className="mt-2 text-xs text-fg-subtle">{name}</span>
            </div>
          </div>
        ))}
      </div>
      {closesOn ? <p className="mt-4 text-sm text-fg-subtle">{closesOn}</p> : null}
    </div>
  );
}

/**
 * Campaign stage at the top of the home page: a 3D coverflow of the live posters that turns
 * on its own (pausable, swipeable, still with reduced motion), next to the title, a big
 * countdown and the apply button. At zero the page refreshes and the campaign is gone.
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
  const reduced = useReducedMotion();
  const now = useSecondClock();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const startX = useRef<number | null>(null);
  const n = slides.length;
  const target = endsAt ? new Date(endsAt).getTime() : null;

  useEffect(() => {
    if (n < 2 || paused || hovered || reduced) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % n), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [n, paused, hovered, reduced]);

  if (target !== null && now !== null && target <= now) return null;

  const go = (i: number) => setIndex(((i % n) + n) % n);
  const label = (i: number) =>
    labels.slide.replace('{n}', String(i + 1)).replace('{total}', String(n));
  const external = href.startsWith('https://');
  const ctaClass = buttonClasses({ size: 'lg', className: 'px-8' });

  return (
    <section aria-labelledby="showcase-title" className="relative isolate overflow-hidden">
      {/* Static brand light and a faint grid; no blur filters so scrolling stays smooth. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(38%_55%_at_72%_48%,color-mix(in_oklab,var(--color-primary)_38%,transparent),transparent_70%),radial-gradient(30%_40%_at_10%_10%,color-mix(in_oklab,var(--color-primary)_16%,transparent),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] [mask-image:radial-gradient(60%_60%_at_50%_45%,black,transparent)] bg-[size:64px_64px]"
      />

      <Container className="grid items-center gap-10 pt-8 pb-14 md:pt-12 md:pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-6">
        {/* Text, countdown, actions */}
        <div className="order-2 flex flex-col items-start gap-6 lg:order-1">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 py-1.5 pr-4 pl-3 text-sm font-medium text-accent">
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            {kicker || labels.live}
          </span>
          <h2
            id="showcase-title"
            className="font-display text-[clamp(2.25rem,1.3rem+3.6vw,4.25rem)] leading-[1] font-semibold tracking-[-0.04em] text-balance text-fg"
          >
            {title}
          </h2>
          {body ? (
            <p className="max-w-[48ch] text-lg leading-relaxed text-fg-muted">{body}</p>
          ) : null}

          {target !== null ? (
            <Countdown target={target} labels={labels} closesOn={closesOn} />
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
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
            <Link
              href="/mentorship"
              className={buttonClasses({ variant: 'secondary', size: 'lg' })}
            >
              {labels.more}
            </Link>
          </div>
        </div>

        {/* Coverflow */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label={labels.region}
          className="order-1 lg:order-2"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHovered(false);
          }}
        >
          <div
            className="relative mx-auto aspect-[5/4] w-full max-w-[40rem] touch-pan-y [perspective:1600px]"
            onPointerDown={(e) => {
              startX.current = e.clientX;
            }}
            onPointerUp={(e) => {
              if (startX.current === null) return;
              const dx = e.clientX - startX.current;
              startX.current = null;
              if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
            }}
          >
            <div
              aria-hidden="true"
              className="absolute inset-x-[15%] bottom-[-6%] h-[18%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(0_0_0/0.6),transparent)]"
            />
            <div className="absolute inset-0 [transform-style:preserve-3d]">
              {slides.map((s, i) => {
                let offset = i - index;
                if (offset > n / 2) offset -= n;
                if (offset < -n / 2) offset += n;
                const front = offset === 0;
                return (
                  <div
                    key={s.id}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={label(i)}
                    aria-hidden={!front}
                    onClick={front ? undefined : () => go(i)}
                    className={cn(
                      'absolute top-0 left-1/2 aspect-[4/5] h-full overflow-hidden rounded-panel border border-white/10 bg-surface shadow-3 will-change-transform',
                      'transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(.2,.75,.2,1)]',
                      !front && 'cursor-pointer',
                    )}
                    style={cardStyle(offset, n)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.image}
                      alt={front ? s.alt : ''}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      loading={Math.abs(offset) <= 1 ? 'eager' : 'lazy'}
                      className="size-full object-cover select-none"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-linear-to-tr from-transparent via-transparent to-white/10"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {n > 1 ? (
            <div className="mt-8 flex items-center justify-center gap-2">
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
                    aria-label={label(i)}
                    aria-current={i === index ? 'true' : undefined}
                    className="group inline-flex size-6 items-center justify-center"
                  >
                    <span
                      className={cn(
                        'block h-1.5 rounded-full transition-[width,background-color] duration-300',
                        i === index ? 'w-6 bg-primary' : 'w-1.5 bg-field group-hover:bg-fg-muted',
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
      </Container>
    </section>
  );
}
