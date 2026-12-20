'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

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

const ART = [
  'from-tone-blue/60 via-tone-violet/20',
  'from-tone-emerald/55 via-tone-blue/20',
  'from-tone-violet/60 via-tone-rose/20',
  'from-tone-amber/55 via-tone-rose/20',
  'from-tone-rose/55 via-tone-violet/20',
] as const;

const DOT: Record<CarouselPost['sourceKind'], string> = {
  medium: 'bg-fg',
  linkedin: 'bg-brand-linkedin',
  native: 'bg-primary',
};

/** Horizontal, snap-scrolling cards with arrow buttons (Raycast's video/extension rows). */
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
        {posts.map((post, i) => {
          const external = post.href.startsWith('http');
          const inner = (
            <>
              <div className="relative aspect-[16/10] overflow-hidden border-b border-line">
                {post.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.cover}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
                  />
                ) : (
                  <div
                    className={cn(
                      'flex size-full flex-col justify-end bg-linear-to-br to-surface-2 p-5',
                      ART[i % ART.length],
                    )}
                  >
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 [background-image:linear-gradient(to_right,rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.06)_1px,transparent_1px)] [background-size:32px_32px]"
                    />
                    <span
                      aria-hidden="true"
                      className="relative text-[5rem] leading-none font-semibold tracking-[-0.06em] text-fg/80"
                    >
                      {post.title.trim().charAt(0)}
                    </span>
                  </div>
                )}
                <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-canvas/80 px-2.5 py-1 text-xs font-medium backdrop-blur">
                  <span
                    aria-hidden="true"
                    className={cn('size-1.5 rounded-full', DOT[post.sourceKind])}
                  />
                  {post.source}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <h3
                  lang={post.lang}
                  className="line-clamp-2 font-semibold leading-snug group-hover:text-fg"
                >
                  {post.title}
                </h3>
                <p className="mt-auto text-sm text-fg-subtle">
                  {post.author}
                  {post.date ? ` · ${post.date}` : ''}
                </p>
              </div>
            </>
          );
          const cls =
            'group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface/60 transition-colors hover:border-line-strong hover:bg-surface';
          return (
            <li
              key={post.key}
              className="w-[82%] shrink-0 snap-start sm:w-[46%] lg:w-[calc((100%-3rem)/4)]"
            >
              {external ? (
                <a href={post.href} target="_blank" rel="noopener noreferrer" className={cls}>
                  {inner}
                  <span className="sr-only">{labels.opensInNewTab}</span>
                </a>
              ) : (
                <Link href={post.href} className={cls}>
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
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
