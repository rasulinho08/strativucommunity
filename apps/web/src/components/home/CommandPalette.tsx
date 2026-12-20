'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChannelLogo } from '@/components/brand/ChannelLogo';
import type { ChannelId } from '@/config/channels';
import { useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

export type PaletteGroup = 'active' | 'events' | 'channels' | 'pages';

export interface PaletteItem {
  id: string;
  group: PaletteGroup;
  title: string;
  subtitle: string;
  /** Right-hand label, e.g. "Poster", "Event". */
  kind: string;
  href: string;
  /** Detail pane. */
  body?: string;
  image?: string | null;
  meta?: string;
  channel?: ChannelId;
  /** Leading glyph when there's no channel logo. */
  glyph?: 'poster' | 'event' | 'page' | 'blog' | 'people' | 'trophy' | 'join' | 'info';
}

export interface PaletteLabels {
  search: string;
  placeholder: string;
  groups: Record<PaletteGroup, string>;
  empty: string;
  open: string;
  actions: string;
  footer: string;
  opensInNewTab: string;
}

const GLYPHS: Record<NonNullable<PaletteItem['glyph']>, string> = {
  poster: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5',
  event: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  page: 'M6 3h9l4 4v14H6zM14 3v5h5',
  blog: 'M5 4h10l4 4v12H5zM8 13h8M8 17h5',
  people:
    'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 010 6.5M18 14.8c1.8.7 3 2.5 3.5 5.2',
  trophy: 'M7 4h10v5a5 5 0 01-10 0zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M12 14v4M8 21h8',
  join: 'M15 3h4v18h-4M10 17l5-5-5-5M15 12H3',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.5v.5',
};

const GLYPH_TONE: Record<PaletteGroup, string> = {
  active: 'bg-primary/15 text-accent',
  events: 'bg-tone-amber/15 text-tone-amber',
  channels: 'bg-surface-3 text-fg',
  pages: 'bg-tone-blue/15 text-tone-blue',
};

const ORDER: PaletteGroup[] = ['active', 'events', 'channels', 'pages'];

const external = (href: string) => /^(https?:|mailto:)/.test(href);

/**
 * A working Raycast-style command bar: type to filter, ↑/↓ to move, Enter to open. On wide
 * screens the selected row shows a detail pane (poster, text). Implemented as an ARIA
 * combobox with a listbox of options.
 */
export function CommandPalette({ items, labels }: { items: PaletteItem[]; labels: PaletteLabels }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // ⌘K / Ctrl+K focuses the search, as the hint in the bar says.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
        input.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    const hits = q
      ? items.filter((i) => `${i.title} ${i.subtitle} ${i.kind}`.toLocaleLowerCase().includes(q))
      : items;
    return ORDER.flatMap((g) => hits.filter((i) => i.group === g));
  }, [items, query]);

  const current = filtered[Math.min(active, filtered.length - 1)];

  const open = (item: PaletteItem | undefined) => {
    if (!item) return;
    if (external(item.href)) window.open(item.href, '_blank', 'noopener,noreferrer');
    else router.push(item.href);
  };

  const move = (delta: number) => {
    if (!filtered.length) return;
    const next = (active + delta + filtered.length) % filtered.length;
    setActive(next);
    list.current
      ?.querySelector<HTMLElement>(`[data-index="${next}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <div className="relative mx-auto w-full max-w-5xl">
      {/* Glow under the window */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-24 h-56 bg-[radial-gradient(50%_50%_at_50%_50%,color-mix(in_oklab,var(--color-primary)_22%,transparent),transparent)]"
      />
      <div className="relative overflow-hidden rounded-[1.25rem] border border-white/10 bg-surface/95 shadow-[0_0_0_1px_rgb(0_0_0/0.4),0_40px_120px_-20px_rgb(0_0_0/0.8),inset_0_1px_0_rgb(255_255_255/0.06)]">
        {/* Search */}
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-5">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5 shrink-0 text-fg-subtle"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4 4" />
          </svg>
          <input
            ref={input}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={current ? `palette-${current.id}` : undefined}
            aria-label={labels.search}
            value={query}
            placeholder={labels.placeholder}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                move(1);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                move(-1);
              } else if (e.key === 'Enter') {
                e.preventDefault();
                open(current);
              }
            }}
            className="min-h-16 flex-1 bg-transparent text-lg text-fg placeholder:text-fg-subtle focus:outline-none"
          />
          <kbd className="hidden rounded-md border border-white/10 bg-white/5 px-2 py-1 font-mono text-xs text-fg-subtle sm:block">
            ⌘ K
          </kbd>
        </div>

        <div className="grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          {/* Results */}
          <ul
            ref={list}
            id="palette-list"
            role="listbox"
            aria-label={labels.search}
            className="h-[22rem] overflow-y-auto p-2 [scrollbar-width:thin]"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-10 text-center text-sm text-fg-subtle">{labels.empty}</li>
            ) : null}
            {filtered.map((item, i) => {
              const header =
                item.group !== filtered[i - 1]?.group ? (
                  <li
                    key={`h-${item.group}`}
                    role="presentation"
                    className="px-3 pt-3 pb-1.5 text-xs font-medium text-fg-subtle"
                  >
                    {labels.groups[item.group]}
                  </li>
                ) : null;
              const selected = current?.id === item.id;
              return [
                header,
                <li
                  key={item.id}
                  id={`palette-${item.id}`}
                  role="option"
                  aria-selected={selected}
                  data-index={i}
                  onMouseMove={() => setActive(i)}
                  onClick={() => open(item)}
                  className={cn(
                    'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2',
                    selected ? 'bg-white/[0.07]' : 'hover:bg-white/[0.03]',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-7 shrink-0 items-center justify-center rounded-md',
                      GLYPH_TONE[item.group],
                    )}
                  >
                    {item.channel ? (
                      <ChannelLogo id={item.channel} className="size-4" />
                    ) : (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        className="size-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d={GLYPHS[item.glyph ?? 'page']} />
                      </svg>
                    )}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm">
                    <span className="text-fg">{item.title}</span>
                    {item.subtitle ? (
                      <span className="ml-2 text-fg-subtle">{item.subtitle}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs text-fg-subtle">{item.kind}</span>
                </li>,
              ];
            })}
          </ul>

          {/* Detail */}
          <div
            aria-live="polite"
            className="hidden h-[22rem] flex-col gap-4 overflow-hidden border-l border-white/[0.07] p-5 md:flex"
          >
            {current ? (
              <>
                {current.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={current.image}
                    src={current.image}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="spot-in min-h-0 w-full flex-1 rounded-xl object-contain"
                  />
                ) : (
                  <div
                    key={current.id}
                    className={cn(
                      'spot-in flex min-h-0 flex-1 items-center justify-center rounded-xl border border-white/[0.06]',
                      'bg-linear-to-br from-primary/15 via-transparent to-primary/5',
                    )}
                  >
                    <span className="flex size-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-fg">
                      {current.channel ? (
                        <ChannelLogo id={current.channel} className="size-8" />
                      ) : (
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          className="size-8"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d={GLYPHS[current.glyph ?? 'page']} />
                        </svg>
                      )}
                    </span>
                  </div>
                )}
                <div className="flex shrink-0 flex-col gap-1.5">
                  <p className="font-semibold">{current.title}</p>
                  {current.meta ? (
                    <p className="font-mono text-xs text-fg-subtle">{current.meta}</p>
                  ) : null}
                  {current.body ? (
                    <p className="line-clamp-3 text-sm text-fg-muted">{current.body}</p>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
        </div>

        {/* Action bar */}
        <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] bg-white/[0.02] px-4 py-2.5 text-xs text-fg-subtle">
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
            {labels.footer}
          </span>
          <span className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => open(current)}
              disabled={!current}
              className="flex min-h-8 items-center gap-2 rounded-md px-2 text-fg hover:bg-white/5 disabled:opacity-40"
            >
              {labels.open}
              <kbd className="rounded border border-white/10 bg-white/5 px-1.5 font-mono">↵</kbd>
              {current && external(current.href) ? (
                <span className="sr-only">{labels.opensInNewTab}</span>
              ) : null}
            </button>
            <span aria-hidden="true" className="h-4 w-px bg-white/10" />
            <span className="hidden items-center gap-2 sm:flex">
              {labels.actions}
              <kbd className="rounded border border-white/10 bg-white/5 px-1.5 font-mono">⌘ K</kbd>
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
