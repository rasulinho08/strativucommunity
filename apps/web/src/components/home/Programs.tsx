'use client';

import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useRef, useState } from 'react';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { usePrefersReducedMotion } from '@/lib/use-reduced-motion';

export interface Program {
  key: string;
  title: string;
  body: string;
  href: '/events' | '/mentorship' | '/blog';
  cta: string;
}

/**
 * What people do in the community, stepped by scroll: the active item opens with its link
 * while the mark makes a full turn beside it.
 */
export function Programs({ title, steps }: { title: string; steps: Program[] }) {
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
      aria-labelledby="programs-title"
      data-scene="programs"
      className={cn('relative', !reduceMotion && 'h-[300vh]')}
    >
      <div className={cn('flex items-center', !reduceMotion && 'sticky top-0 h-svh')}>
        <Container className="grid w-full items-center gap-4 pt-24 pb-6 lg:grid-cols-2 lg:gap-16 lg:pt-20">
          <div className="flex flex-col gap-6 lg:gap-10">
            <h2 id="programs-title" className="home-heading max-w-[13ch]">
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
                        layoutId="program-line"
                        className="absolute inset-x-0 -top-px h-0.5 bg-primary"
                      />
                    ) : null}
                    <div className="flex gap-5">
                      <div className="flex-1">
                        <h3
                          className={cn(
                            'text-2xl font-semibold tracking-[-0.03em] transition-colors duration-300 lg:text-4xl',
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
                          <div className="max-w-[44ch] overflow-hidden text-fg-muted lg:text-lg">
                            <p className="pt-2">{step.body}</p>
                            <Link
                              href={step.href}
                              tabIndex={on ? undefined : -1}
                              data-scene-lit
                              className="mt-3 inline-flex min-h-11 items-center font-semibold text-fg underline decoration-line-strong decoration-2 underline-offset-8 hover:decoration-primary"
                            >
                              {step.cta}
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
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
