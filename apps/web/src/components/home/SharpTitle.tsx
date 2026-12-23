'use client';

import { useEffect, useRef } from 'react';

/**
 * A heading whose letters come into focus one after another, once, when it is first reached.
 * The server sends it sharp, so it reads without JavaScript and is never hidden while on screen.
 */
export function SharpTitle({
  children,
  id,
  className,
}: {
  children: string;
  id?: string;
  className?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.sharp = 'wait';
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        el.dataset.sharp = 'in';
        seen.disconnect();
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      delete el.dataset.sharp;
    };
  }, [children]);

  let n = 0;
  return (
    <h2 ref={ref} id={id} className={className}>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {children.split(' ').map((word, w) => (
          <span key={w}>
            {w ? ' ' : ''}
            <span className="inline-block whitespace-nowrap">
              {[...word].map((letter, i) => (
                <span
                  key={i}
                  className="sharp-letter"
                  style={{ '--n': n++ } as React.CSSProperties}
                >
                  {letter}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </h2>
  );
}
