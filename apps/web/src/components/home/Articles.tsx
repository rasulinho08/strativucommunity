'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { ThreeDMarquee } from '@/components/ui/3d-marquee';
import { articles } from '@/config/articles';
import { usePrefersReducedMotion } from '@/lib/use-reduced-motion';
import { ArticleCard } from './ArticleCard';

/** Each author once, in the order of the config, with their selected articles. */
const authors = [...new Set(articles.map((article) => article.author))].map((author) => ({
  author,
  items: articles.filter((article) => article.author === author),
}));

/**
 * Spread the cards so one author's two articles don't sit next to each other: everyone's
 * first article, then everyone's second.
 */
const spread = [0, 1].flatMap((i) => authors.flatMap(({ items }) => items[i] ?? []));

export function Articles() {
  const t = useTranslations('home.articles');
  const reduceMotion = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);

  const tiles = useMemo(
    () => [
      ...spread.map((article, index) => ({
        key: `${article.author}-${article.title}`,
        node: <ArticleCard article={article} tone={index} />,
      })),
      // 15 articles + 1 brand tile = four full columns.
      {
        key: 'brand',
        node: (
          <div className="flex size-full items-center justify-center border border-accent/25 bg-canvas">
            <Logo height={64} />
          </div>
        ),
      },
    ],
    [],
  );
  const wall = useMemo(
    () => [...tiles, ...tiles.map((tile) => ({ ...tile, key: `${tile.key}-again` }))],
    [tiles],
  );

  return (
    <section aria-labelledby="articles-title" className="border-t border-line/60">
      <Container className="flex flex-col gap-8 py-24 md:py-28">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 id="articles-title" className="font-display text-title text-balance">
            {t('title')}
          </h2>
          {/* Motion that runs for more than 5 seconds needs a way to stop it (WCAG 2.2.2). */}
          {reduceMotion ? null : (
            <Button
              variant="secondary"
              className="self-start md:self-auto"
              onClick={() => setPaused(!paused)}
            >
              {paused ? t('play') : t('pause')}
            </Button>
          )}
        </div>

        {/* Navy frame with a soft brand glow; the inner shadow fades the tiles into the edges. */}
        <div
          aria-hidden="true"
          className="relative isolate overflow-hidden rounded-3xl border border-line bg-[radial-gradient(70%_90%_at_50%_0%,color-mix(in_oklab,var(--color-primary)_22%,transparent),transparent_70%)] bg-canvas after:pointer-events-none after:absolute after:inset-0 after:z-40 after:rounded-3xl after:shadow-[inset_0_0_70px_28px_var(--color-canvas)] max-sm:after:shadow-[inset_0_0_36px_12px_var(--color-canvas)]"
        >
          {/* The layout is built for tall columns (about 8 tiles each, like the original), so the
              16 tiles are shown twice: neighbouring columns still differ. */}
          <ThreeDMarquee items={wall} paused={paused} />
        </div>

        {/* Not shown: gives screen readers the same articles, since the 3D wall is hidden. */}
        <ul className="sr-only">
          {articles.map((article) => (
            <li key={article.title}>
              <span lang={article.lang}>{article.title}</span> – {article.author}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
