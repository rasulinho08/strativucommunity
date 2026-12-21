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
  join: string;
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
 * Where a card sits in the coverflow, by its distance from the front card. Before the first
 * paint every card is stacked in the middle, so the deck fans out once when the page opens.
 * Only transform and opacity change, so the browser composites instead of repainting.
 */
function cardStyle(offset: number, visible: boolean): React.CSSProperties {
  const d = Math.abs(offset);
  if (!visible) {
    return { transform: 'translateX(-50%) scale(0.82)', opacity: 0, zIndex: 30 - d };
  }
  if (d > 2) return { transform: 'translateX(-50%) scale(0.6)', opacity: 0, zIndex: 0 };
  const x = offset * 46;
  const rotate = -offset * 30;
  const scale = 1 - d * 0.14;
  return {
    transform: `translateX(calc(-50% + ${x}%)) translateZ(${-d * 140}px) rotateY(${rotate}deg) scale(${scale})`,
    opacity: d === 0 ? 1 : d === 1 ? 0.7 : 0.3,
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
 * Campaign first screen that stands in for the home hero while a campaign is live.
 * The posters sit in a 3D coverflow that fans out on load, turns on its own (with a progress
 * bar per poster), follows the pointer with a tilt and glare on the front card, and floats
 * gently. Swipe, click a side card, arrows and pause all work; reduced motion stills it all.
 * With a single poster, two dimmed copies stand behind it so the deck never looks empty.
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
  const [opened, setOpened] = useState(false);
  const startX = useRef<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const n = slides.length;
  const target = endsAt ? new Date(endsAt).getTime() : null;
  const running = n > 1 && !paused && !hovered && !reduced;

  // Fan the deck out once, right after the first paint.
  useEffect(() => {
    const id = window.setTimeout(() => setOpened(true), 80);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % n), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [running, n, index]);

  if (target !== null && now !== null && target <= now) return null;

  const go = (i: number) => setIndex(((i % n) + n) % n);
  const label = (i: number) =>
    labels.slide.replace('{n}', String(i + 1)).replace('{total}', String(n));
  const external = href.startsWith('https://');

  // Pointer tilt: write CSS variables straight to the stage, no React re-render per move.
  const tilt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const el = stage.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--ry', `${(px - 0.5) * 16}deg`);
      el.style.setProperty('--rx', `${(0.5 - py) * 12}deg`);
      el.style.setProperty('--gx', `${px * 100}%`);
      el.style.setProperty('--gy', `${py * 100}%`);
      el.style.setProperty('--glare', '1');
    });
  };
  const untilt = () => {
    const el = stage.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--glare', '0');
  };

  // A lone poster gets two dimmed copies behind it.
  const first = slides[0] as Slide;
  const cards =
    n === 1
      ? [
          { key: 'ghost-l', slide: first, offset: -1, ghost: true },
          { key: 'ghost-r', slide: first, offset: 1, ghost: true },
          { key: first.id, slide: first, offset: 0, ghost: false },
        ]
      : slides.map((s, i) => {
          let offset = i - index;
          if (offset > n / 2) offset -= n;
          if (offset < -n / 2) offset += n;
          return { key: s.id, slide: s, offset, ghost: false };
        });

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(38%_55%_at_72%_48%,color-mix(in_oklab,var(--color-primary)_40%,transparent),transparent_70%),radial-gradient(30%_40%_at_8%_8%,color-mix(in_oklab,var(--color-primary)_16%,transparent),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] [mask-image:radial-gradient(60%_60%_at_50%_45%,black,transparent)] bg-[size:64px_64px]"
      />

      <Container className="grid min-h-[calc(100svh-5.5rem)] items-center gap-10 pt-8 pb-14 md:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-6">
        {/* Text, countdown, actions */}
        <div className="order-2 flex flex-col items-start gap-6 lg:order-1">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 py-1.5 pr-4 pl-3 text-sm font-medium text-accent">
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            {kicker || labels.live}
          </span>
          <h1
            id="hero-title"
            className="font-display text-[clamp(2.5rem,1.3rem+4vw,4.75rem)] leading-[0.98] font-semibold tracking-[-0.045em] text-balance text-fg"
          >
            {title}
          </h1>
          {body ? (
            <p className="max-w-[48ch] text-lg leading-relaxed text-fg-muted">{body}</p>
          ) : null}

          {target !== null ? (
            <Countdown target={target} labels={labels} closesOn={closesOn} />
          ) : null}

          <div className="flex flex-col items-start gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {href ? (
                external ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClasses({ size: 'lg', className: 'px-8' })}
                  >
                    {cta}
                    <span className="sr-only"> ({labels.opensInNewTab})</span>
                  </a>
                ) : (
                  <Link href={href} className={buttonClasses({ size: 'lg', className: 'px-8' })}>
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
            <Link
              href="/signup"
              className="text-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline"
            >
              {labels.join}
            </Link>
          </div>
        </div>

        {/* Poster stage */}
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
            ref={stage}
            className="poster-stage relative mx-auto aspect-[5/4] w-full max-w-[42rem] touch-pan-y [perspective:1600px]"
            onPointerMove={tilt}
            onPointerLeave={untilt}
            onPointerDown={(e) => {
              startX.current = e.clientX;
            }}
            onPointerUp={(e) => {
              if (startX.current === null || n < 2) return;
              const dx = e.clientX - startX.current;
              startX.current = null;
              if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
            }}
          >
            {/* Slow orbit ring behind the deck */}
            <div
              aria-hidden="true"
              className="absolute inset-[4%] flex items-center justify-center"
            >
              <div className="orbit-spin relative aspect-square h-full rounded-full border border-white/[0.07]">
                <span className="absolute top-[6%] left-1/2 size-2 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_12px_var(--color-primary)]" />
                <span className="absolute bottom-[14%] left-[8%] size-1.5 rounded-full bg-accent/70" />
              </div>
            </div>
            <div
              aria-hidden="true"
              className="absolute inset-x-[18%] bottom-[-5%] h-[16%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(0_0_0/0.65),transparent)]"
            />

            <div className="absolute inset-0 [transform-style:preserve-3d]">
              {cards.map(({ key, slide, offset, ghost }) => {
                const front = offset === 0 && !ghost;
                const realIndex = slides.indexOf(slide);
                return (
                  <div
                    key={key}
                    role={ghost ? undefined : 'group'}
                    aria-roledescription={ghost ? undefined : 'slide'}
                    aria-label={ghost ? undefined : label(realIndex)}
                    aria-hidden={!front}
                    onClick={front || ghost ? undefined : () => go(realIndex)}
                    className={cn(
                      'absolute top-0 left-1/2 aspect-[4/5] h-full will-change-transform',
                      'transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(.2,.75,.2,1)]',
                      !front && !ghost && 'cursor-pointer',
                      ghost && 'pointer-events-none',
                    )}
                    style={{
                      ...cardStyle(offset, opened || reduced),
                      ...(ghost ? { opacity: opened || reduced ? 0.28 : 0 } : null),
                    }}
                  >
                    <div className={cn('size-full', front && 'poster-float')}>
                      <div
                        className={cn(
                          'relative size-full overflow-hidden rounded-panel border border-white/10 bg-surface shadow-3',
                          front && 'poster-tilt',
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={slide.image}
                          alt={front ? slide.alt : ''}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          loading={Math.abs(offset) <= 1 ? 'eager' : 'lazy'}
                          className={cn(
                            'size-full object-cover select-none',
                            ghost && 'brightness-50',
                          )}
                        />
                        {front ? (
                          <span
                            aria-hidden="true"
                            className="poster-glare pointer-events-none absolute inset-0"
                          />
                        ) : null}
                      </div>
                    </div>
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
              <div className="flex items-center gap-1.5">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={label(i)}
                    aria-current={i === index ? 'true' : undefined}
                    className="group inline-flex h-6 items-center"
                  >
                    <span
                      className={cn(
                        'relative block h-1.5 overflow-hidden rounded-full transition-[width,background-color] duration-300',
                        i === index ? 'w-10 bg-field' : 'w-1.5 bg-field group-hover:bg-fg-muted',
                      )}
                    >
                      {i === index ? (
                        <span
                          key={`${index}-${running}`}
                          className={cn(
                            'absolute inset-0 rounded-full bg-primary',
                            running ? 'spot-progress' : '',
                          )}
                          style={{ '--spot-duration': `${AUTOPLAY_MS}ms` } as React.CSSProperties}
                        />
                      ) : null}
                    </span>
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
