'use client';

import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useRef, useState } from 'react';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { usePrefersReducedMotion } from '@/lib/use-reduced-motion';

export interface MentorStep {
  key: string;
  title: string;
  body: string;
}

/**
 * How mentoring works, stepped by scroll: the active step opens while, on the right, two
 * spheres (mentor and participant) circle closer and meet at the last one.
 */
export function MentorSteps({
  title,
  steps,
  cta,
  become,
}: {
  title: string;
  steps: MentorStep[];
  cta: string;
  become: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', (v) =>
    setActive(Math.min(steps.length - 1, Math.max(0, Math.floor(v * steps.length)))),
  );

  return (
    <section
      ref={ref}
      aria-labelledby="mentor-steps-title"
      data-scene="mentor"
      className={cn('relative', !reduceMotion && 'h-[300vh]')}
    >
      <div className={cn('flex items-center', !reduceMotion && 'sticky top-0 h-svh')}>
        <Container className="grid w-full items-center gap-4 pt-24 pb-6 lg:grid-cols-2 lg:gap-16 lg:pt-20">
          <div className="flex flex-col gap-6 lg:gap-10">
            <h2 id="mentor-steps-title" className="home-heading max-w-[13ch]">
              {title}
            </h2>
            <ol className="flex flex-col">
              {steps.map((step, i) => {
                const on = reduceMotion || i === active;
                return (
                  <li key={step.key} className="relative border-t border-line py-4 lg:py-5">
                    {!reduceMotion && i === active ? (
                      <motion.span
                        aria-hidden="true"
                        layoutId="mentor-step-line"
                        className="absolute inset-x-0 -top-px h-0.5 bg-primary"
                      />
                    ) : null}
                    <div className="flex gap-5">
                      <span className="w-5 pt-0.5 text-lg text-fg-subtle tabular-nums">
                        {i + 1}
                      </span>
                      <div className="flex-1">
                        <h3
                          className={cn(
                            'text-xl font-semibold tracking-[-0.02em] transition-colors duration-300 lg:text-2xl',
                            on ? 'text-fg' : 'text-fg-subtle',
                          )}
                        >
                          {step.title}
                        </h3>
                        <div
                          className={cn(
                            'grid transition-[grid-template-rows,opacity] duration-500 motion-reduce:transition-none',
                            on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                          )}
                        >
                          <p className="max-w-[44ch] overflow-hidden text-fg-muted lg:text-lg">
                            <span className="block pt-2">{step.body}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
            <div className="flex flex-wrap gap-3">
              <Link href="/mentorship" className="home-cta">
                {cta}
              </Link>
              <Link href="/mentors/apply" className="home-cta-quiet">
                {become}
              </Link>
            </div>
          </div>
          <div
            data-scene-anchor
            aria-hidden="true"
            className="order-first mx-auto h-[26svh] w-full lg:order-none lg:h-[min(70svh,38rem)]"
          />
        </Container>
      </div>
    </section>
  );
}
