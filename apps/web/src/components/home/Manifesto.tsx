'use client';

import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useRef } from 'react';
import { Container } from '@/components/ui/Container';
import { usePrefersReducedMotion } from '@/lib/use-reduced-motion';

function Word({
  children,
  at,
  progress,
}: {
  children: string;
  at: [number, number];
  progress: MotionValue<number>;
}) {
  const opacity = useTransform(progress, at, [0.16, 1]);
  return <motion.span style={{ opacity }}>{children} </motion.span>;
}

/**
 * One sentence, read at the pace of the scroll: each word lights up while the mark turns
 * above it. With reduced motion it is a plain paragraph.
 */
export function Manifesto({ text }: { text: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const words = text.split(' ');
  const cls =
    'mx-auto max-w-[26ch] text-center text-[clamp(1.6rem,min(0.9rem+2.8vw,6.4svh),3.5rem)] leading-[1.12] font-semibold tracking-[-0.04em]';

  if (reduceMotion)
    return (
      <section>
        <Container className="py-28">
          <p className={cls}>{text}</p>
        </Container>
      </section>
    );

  return (
    <section ref={ref} data-scene="path" className="relative h-[230vh]">
      <div className="sticky top-0 flex h-svh items-center">
        <Container className="flex flex-col items-center gap-8 pt-24 md:gap-10">
          <div data-scene-anchor aria-hidden="true" className="size-[min(38vw,24svh)]" />
          <p className={cls}>
            {words.map((word, i) => {
              const from = 0.08 + (i / words.length) * 0.72;
              return (
                <Word key={i} at={[from, from + 0.08]} progress={scrollYProgress}>
                  {word}
                </Word>
              );
            })}
          </p>
        </Container>
      </div>
    </section>
  );
}
