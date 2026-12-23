'use client';

import { useScroll } from 'motion/react';
import { useEffect, useRef } from 'react';

const BARS = 7;

/**
 * Bars that thicken with the scroll until they close into the coloured band below (or, with
 * `closing`, thin out again after it). One scroll-linked variable drives them all; with
 * reduced motion they stand still.
 */
export function StripeWipe({ closing = false }: { closing?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end center'] });
  useEffect(() => {
    const set = (v: number) => ref.current?.style.setProperty('--v', v.toFixed(3));
    set(scrollYProgress.get());
    return scrollYProgress.on('change', set);
  }, [scrollYProgress]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-closing={closing || undefined}
      className="stripes flex h-[42vh] flex-col"
    >
      {Array.from({ length: BARS }, (_, i) => (
        <span
          key={i}
          style={{ '--i': i } as React.CSSProperties}
          className="flex-1 bg-primary-line"
        />
      ))}
    </div>
  );
}
