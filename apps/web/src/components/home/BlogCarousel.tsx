'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PostCard } from './PostCard';

export interface CarouselPost {
  key: string;
  title: string;
  author: string;
  lang: string;
  /** Badge text: Medium, LinkedIn or Strativu. */
  source: string;
  sourceKind: 'medium' | 'linkedin' | 'native';
  cover: string | null;
  date: string | null;
  /** Site path or external URL. */
  href: string;
}

/** Horizontal, snap-scrolling cards with arrow buttons (small screens and reduced motion). */
export function BlogCarousel({
  posts,
  labels,
}: {
  posts: CarouselPost[];
  labels: { previous: string; next: string; opensInNewTab: string; region: string };
}) {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft < 8,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8,
    });
  }, []);

  useEffect(() => {
    update();
    const el = track.current;
    el?.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [update]);

  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector('li');
    const step = card ? card.getBoundingClientRect().width + 16 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end gap-2">
        <ArrowButton
          label={labels.previous}
          disabled={edges.start}
          onClick={() => scroll(-1)}
          dir={-1}
        />
        <ArrowButton label={labels.next} disabled={edges.end} onClick={() => scroll(1)} dir={1} />
      </div>
      <ul
        ref={track}
        aria-label={labels.region}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:-mx-0 sm:scroll-px-0 sm:px-0 motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
      >
        {posts.map((post, i) => (
          <li key={post.key} className="h-[25rem] w-[82%] shrink-0 snap-start pt-2 sm:w-[46%]">
            <PostCard post={post} index={i} opensInNewTab={labels.opensInNewTab} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function ArrowButton({
  label,
  disabled,
  onClick,
  dir,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  dir: 1 | -1;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex size-11 items-center justify-center rounded-full border border-line-strong bg-surface/70 text-fg-muted transition-colors hover:border-fg/40 hover:text-fg disabled:opacity-40 disabled:hover:border-line-strong"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={dir === 1 ? 'M6 4l4 4-4 4' : 'M10 4l-4 4 4 4'} />
      </svg>
      <span className="sr-only">{label}</span>
    </button>
  );
}
