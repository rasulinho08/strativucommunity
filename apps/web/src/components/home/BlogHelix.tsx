'use client';

import { useMotionValueEvent, useScroll } from 'motion/react';
import { useCallback, useEffect, useRef } from 'react';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { CarouselPost } from './BlogCarousel';
import { PostCard } from './PostCard';

/** Degrees and pixels between neighbours on the helix. */
const STEP = 40;
const RISE = 84;
const RADIUS = 560;

/**
 * Posts on a helix that turns and climbs with the scroll (large screens); the titles are the
 * covers. Tabbing to a card scrolls the page to the point where it faces the reader.
 */
export function BlogHelix({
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
      [...el.children].forEach((child, i) => {
        const card = child as HTMLElement;
        const away = i - front;
        const a = (away * STEP * Math.PI) / 180;
        const facing = Math.abs(away * STEP) < 125 ? (Math.cos(a) + 0.55) / 1.55 : 0;
        card.style.transform = `translate(-50%, -50%) translate3d(${Math.sin(a) * RADIUS}px, ${away * RISE}px, ${(Math.cos(a) - 1) * RADIUS}px) rotateY(${away * STEP}deg)`;
        card.style.opacity = String(Math.max(0, Math.min(1, facing * 1.5)));
        card.style.zIndex = String(Math.round(facing * 100));
        card.style.visibility = facing <= 0 ? 'hidden' : 'visible';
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
      <div className="sticky top-0 h-svh overflow-hidden">
        <Container className="relative z-10 flex h-full max-w-none flex-col justify-end pb-14">
          <div className="flex items-end justify-between gap-6">
            <h2 id="articles-title" className="home-heading max-w-[9ch]">
              {title}
            </h2>
            <Link href="/blog" className="home-cta-quiet bg-canvas">
              {all}
            </Link>
          </div>
        </Container>
        <ul ref={ring} className="absolute inset-0 rotate-[-7deg] [perspective:1400px]">
          {posts.map((post, i) => (
            <li
              key={post.key}
              className="absolute top-[52%] left-1/2 h-[25rem] w-[20rem]"
              onFocus={(e) => {
                if (e.target.matches(':focus-visible')) face(i);
              }}
            >
              <PostCard post={post} index={i} opensInNewTab={opensInNewTab} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
