'use client';

import { useRef } from 'react';
import { Logo } from '@/components/brand/Logo';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';

/**
 * Closing invitation: the mark comes back together with one person missing. Reaching for the
 * button (hover or focus; on touch, arriving here) drops them into place.
 */
export function SeatCta({ title, body, button }: { title: string; body: string; button: string }) {
  const ref = useRef<HTMLElement>(null);
  const join = (on: boolean) => () => {
    if (ref.current) ref.current.dataset.joined = String(on);
  };
  return (
    <section ref={ref} aria-labelledby="cta-title" data-scene="cta" className="relative">
      <Container className="flex min-h-svh flex-col items-center justify-center gap-6 pt-32 pb-20 text-center">
        <div
          data-scene-anchor
          aria-hidden="true"
          className="flex aspect-square w-[min(74vw,48svh)] items-center justify-center"
        >
          <Logo variant="mark" height={256} className="scene-still" />
        </div>
        <h2 id="cta-title" className="home-heading max-w-[14ch]">
          {title}
        </h2>
        <p className="text-lg text-fg-muted">{body}</p>
        <Link
          href="/signup"
          className="home-cta"
          onPointerEnter={join(true)}
          onPointerLeave={join(false)}
          onFocus={join(true)}
          onBlur={join(false)}
        >
          {button}
        </Link>
      </Container>
    </section>
  );
}
