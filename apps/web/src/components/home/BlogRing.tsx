'use client';

import { useMotionValueEvent, useScroll } from 'motion/react';
import { useCallback, useEffect, useRef } from 'react';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { CarouselPost } from './BlogCarousel';
import { PostCard } from './PostCard';

const STEP = 25;
const CARD = 336;
const RADIUS = Math.round((CARD + 26) / 2 / Math.tan(((STEP / 2) * Math.PI) / 180));

/**
 * Posts on the inside of a cylinder that turns with the scroll (large screens). The titles are
 * the covers. Tabbing to a card scrolls the page to the point where it faces the reader.
 */
export function BlogRing({
  posts,
  title,
  all,
  opensInNewTab,
}: {
  posts: CarouselPost[];
  title: string;
  all: string;
  opensInNewTab: string;
}) {
  const section = useRef<HTMLElement>(null);
  const ring = useRef<HTMLUListElement>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });

  const turn = useCallback(
    (v: number) => {
      const el = ring.current;
      if (!el) return;
      const front = v * (posts.length - 1);
      el.style.transform = `translateZ(${RADIUS}px) rotateY(${front * STEP}deg)`;
      [...el.children].forEach((child, i) => {
        const away = Math.abs(i - front);
        (child as HTMLElement).style.opacity = String(Math.max(0, Math.min(1, 3.4 - away)));
        (child as HTMLElement).style.pointerEvents = away > 2.6 ? 'none' : '';
      });
    },
    [posts.length],
  );
  useMotionValueEvent(scrollYProgress, 'change', turn);
  useEffect(() => turn(scrollYProgress.get()), [turn, scrollYProgress]);

  const face = (i: number) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const travel = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (travel * i) / Math.max(1, posts.length - 1) });
  };

  return (
    <section
      ref={section}
      aria-labelledby="articles-title"
      data-scene="none"
      style={{ height: `${100 + posts.length * 26}vh` }}
      className="relative"
    >
      <div className="sticky top-0 flex h-svh flex-col justify-center gap-10 overflow-hidden pt-24 pb-10">
        <Container className="flex items-end justify-between gap-6">
          <h2 id="articles-title" className="home-heading">
            {title}
          </h2>
          <Link
            href="/blog"
            className="shrink-0 pb-2 font-semibold underline decoration-line-strong underline-offset-4 hover:decoration-fg"
          >
            {all}
          </Link>
        </Container>
        <div className="relative h-[27rem] [perspective:1500px]">
          <ul
            ref={ring}
            className="absolute top-0 left-1/2 h-full w-0 [transform-style:preserve-3d]"
          >
            {posts.map((post, i) => {
              return (
                <li
                  key={post.key}
                  className="absolute top-0 h-full [backface-visibility:hidden]"
                  style={{
                    width: CARD,
                    left: -CARD / 2,
                    transform: `rotateY(${-i * STEP}deg) translateZ(${-RADIUS}px)`,
                  }}
                  onFocus={(e) => {
                    if (e.target.matches(':focus-visible')) face(i);
                  }}
                >
                  <PostCard post={post} index={i} opensInNewTab={opensInNewTab} />
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
