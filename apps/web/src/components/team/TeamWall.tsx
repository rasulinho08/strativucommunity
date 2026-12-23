'use client';

import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { usePrefersReducedMotion } from '@/lib/use-reduced-motion';

export interface TeamPerson {
  name: string;
  role: string;
  photo: string | null;
  linkedin: string | null;
}

const FACE = [
  'bg-primary text-on-primary',
  'bg-fg text-canvas',
  'bg-surface-3 text-fg',
  'bg-surface text-fg ring-1 ring-line-strong ring-inset',
] as const;

/** Where each card comes from (vw, vh) and how it lies on the wall (offset %, degrees). */
const THROW = [
  { x: -90, y: -40, r: -38, dx: -1.2, dy: 1.5, lie: -4 },
  { x: 20, y: -120, r: 30, dx: 0.8, dy: -2, lie: 2.5 },
  { x: 95, y: -50, r: 44, dx: -0.6, dy: 2.2, lie: -2 },
  { x: 100, y: 30, r: -30, dx: 1.2, dy: -1, lie: 4 },
  { x: -100, y: 50, r: 36, dx: 1.4, dy: 0.8, lie: 3 },
  { x: -30, y: 125, r: -42, dx: -1, dy: -1.6, lie: -3 },
  { x: 40, y: 120, r: 26, dx: 0.6, dy: 1.4, lie: 2 },
  { x: 95, y: 80, r: -34, dx: -1.4, dy: -0.8, lie: -4.5 },
] as const;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('');

function Face({ person, index }: { person: TeamPerson; index: number }) {
  return (
    <span
      className={cn(
        'relative flex size-full flex-col justify-between overflow-hidden rounded-2xl p-4 text-left md:rounded-3xl md:p-5',
        FACE[(index + Math.floor(index / 4)) % FACE.length],
      )}
    >
      {person.photo ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={person.photo}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 size-full object-cover"
          />
          <span className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-night/90 to-transparent" />
        </>
      ) : null}
      <span
        aria-hidden="true"
        className={cn(
          'text-[clamp(2.5rem,1.5rem+4vw,6rem)] leading-[0.85] font-semibold tracking-[-0.07em]',
          person.photo && 'invisible',
        )}
      >
        {initials(person.name)}
      </span>
      <span className={cn('relative flex flex-col', person.photo && 'text-night-fg')}>
        <span className="text-sm leading-tight font-semibold md:text-lg">{person.name}</span>
        <span className="text-xs md:text-sm">{person.role}</span>
      </span>
    </span>
  );
}

function Thrown({
  index,
  total,
  progress,
  children,
}: {
  index: number;
  total: number;
  progress: MotionValue<number>;
  children: React.ReactNode;
}) {
  const from = THROW[index % THROW.length]!;
  const start = 0.06 + (index / total) * 0.6;
  const at = [start, start + 0.24];
  // Ease out so each card lands instead of stopping.
  const land = useTransform(progress, at, [1, 0], { ease: (v) => 1 - (1 - v) ** 3 });
  const x = useTransform(land, (v) => `${v * from.x}vw`);
  const y = useTransform(land, (v) => `${v * from.y}vh`);
  const rotate = useTransform(land, (v) => from.lie + v * from.r);
  const visibility = useTransform(land, (v) => (v > 0.995 ? 'hidden' : 'visible'));
  return (
    <motion.div style={{ x, y, rotate, visibility }} className="size-full">
      {children}
    </motion.div>
  );
}

/**
 * The team as cards thrown onto a wall by the scroll: they fly in from every side over the
 * title and land in a loose grid. Choosing one brings it forward and pushes the rest back.
 * With reduced motion it is a plain grid.
 */
export function TeamWall({
  title,
  hint,
  close,
  opensInNewTab,
  people,
}: {
  title: string;
  hint: string;
  close: string;
  opensInNewTab: string;
  people: TeamPerson[];
}) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = usePrefersReducedMotion();
  const [picked, setPicked] = useState<number | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const fade = useTransform(scrollYProgress, [0.1, 0.6], [1, 0.14]);

  useEffect(() => {
    if (picked === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPicked(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picked]);

  if (reduceMotion)
    return (
      <section aria-labelledby="team-title" data-scene="none" className="page-container py-16">
        <h1 id="team-title" className="home-heading max-w-[14ch]">
          {title}
        </h1>
        <ul className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {people.map((person, i) => (
            <li key={person.name} className="flex aspect-[4/5] flex-col gap-2">
              <Face person={person} index={i} />
              {person.linkedin ? (
                <a
                  href={person.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm underline underline-offset-4"
                >
                  LinkedIn<span className="sr-only"> {opensInNewTab}</span>
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    );

  const person = picked === null ? null : people[picked];
  const rows = { wide: Math.ceil(people.length / 4), narrow: Math.ceil(people.length / 2) };

  return (
    <section
      ref={ref}
      aria-labelledby="team-title"
      data-scene="none"
      className="relative -mt-20 h-[340vh]"
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        <motion.h1
          id="team-title"
          style={{ opacity: fade }}
          className="absolute inset-0 flex items-center justify-center px-4 text-center text-[clamp(3rem,1rem+10vw,11rem)] leading-[0.92] font-semibold tracking-[-0.06em] text-balance"
        >
          {title}
        </motion.h1>
        <ul className="absolute inset-x-3 top-32 bottom-20 md:inset-x-[6vw] md:top-28 md:bottom-24">
          {people.map((p, i) => {
            const throwAt = THROW[i % THROW.length]!;
            const place = (cols: number, count: number) => ({
              left: `${((i % cols) + 0.5) * (100 / cols) + throwAt.dx}%`,
              top: `${(Math.floor(i / cols) + 0.5) * (100 / count) + throwAt.dy}%`,
            });
            const wide = place(4, rows.wide);
            const narrow = place(2, rows.narrow);
            const on = picked === i;
            const col = i % 4;
            const pushed = picked !== null && !on ? Math.sign(col - (picked % 4)) * 14 : 0;
            return (
              <li
                key={p.name}
                style={
                  {
                    '--x': wide.left,
                    '--y': wide.top,
                    '--mx': narrow.left,
                    '--my': narrow.top,
                    '--h': `${Math.min(46, 92 / rows.wide)}%`,
                    '--mh': `${92 / rows.narrow}%`,
                    zIndex: on ? 40 : i,
                  } as React.CSSProperties
                }
                className="absolute top-[var(--my)] left-[var(--mx)] h-[var(--mh)] w-[45%] -translate-1/2 md:top-[var(--y)] md:left-[var(--x)] md:h-[var(--h)] md:w-[min(21%,20rem)]"
              >
                <Thrown index={i} total={people.length} progress={scrollYProgress}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPicked(on ? null : i)}
                    style={{
                      transform: on
                        ? `rotate(${-throwAt.lie}deg) scale(1.16)`
                        : `translateX(${pushed}%) scale(${picked === null ? 1 : 0.94})`,
                    }}
                    className={cn(
                      'block size-full cursor-pointer rounded-2xl shadow-3 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] md:rounded-3xl',
                      picked !== null && !on && 'opacity-45',
                    )}
                  >
                    <Face person={p} index={i} />
                  </button>
                </Thrown>
              </li>
            );
          })}
        </ul>
        <div
          aria-live="polite"
          className="absolute inset-x-0 bottom-5 z-50 flex min-h-12 items-center justify-center gap-5 px-4 text-fg-muted"
        >
          {person ? (
            <>
              <span>
                <span className="font-semibold text-fg">{person.name}</span>, {person.role}
              </span>
              {person.linkedin ? (
                <a
                  href={person.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-fg underline underline-offset-4"
                >
                  LinkedIn<span className="sr-only"> {opensInNewTab}</span>
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => setPicked(null)}
                className="min-h-11 underline underline-offset-4 hover:text-fg"
              >
                {close}
              </button>
            </>
          ) : (
            hint
          )}
        </div>
      </div>
    </section>
  );
}
