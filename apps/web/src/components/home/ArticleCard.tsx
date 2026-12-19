import { PeopleGlyph } from '@/components/brand/PeopleGlyph';
import { Avatar } from '@/components/ui/Avatar';
import type { Article } from '@/config/articles';
import { cn } from '@/lib/cn';

/**
 * One navy family for every card. Only the direction of a soft brand-blue light changes, so
 * neighbours are distinguishable without the wall turning into a patchwork.
 */
const LIGHT = [
  'bg-[radial-gradient(120%_110%_at_0%_0%,color-mix(in_oklab,var(--color-primary)_38%,transparent),transparent_62%)]',
  'bg-[radial-gradient(120%_110%_at_100%_0%,color-mix(in_oklab,var(--color-accent)_18%,transparent),transparent_60%)]',
  'bg-[radial-gradient(130%_120%_at_100%_100%,color-mix(in_oklab,var(--color-primary)_34%,transparent),transparent_62%)]',
] as const;

/** One tile of the articles marquee. Sized for the marquee's ~400px-wide columns. */
export function ArticleCard({ article, tone }: { article: Article; tone: number }) {
  return (
    <div
      className={cn(
        'relative flex size-full flex-col justify-between gap-3 border border-line bg-surface p-6',
        LIGHT[tone % LIGHT.length],
      )}
    >
      {/* The logo gradient as a thin top edge. */}
      <span className="absolute inset-x-6 top-0 h-[3px] rounded-b-full bg-linear-to-r from-accent to-primary" />
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full border border-line bg-canvas/50 px-3 py-1 text-base font-semibold text-accent">
          {article.topic}
        </span>
        <PeopleGlyph className="h-6 w-7 opacity-70" />
      </div>
      <p
        lang={article.lang}
        className="font-display line-clamp-4 text-[1.75rem] leading-tight text-balance"
      >
        {article.title}
      </p>
      <div className="flex items-center gap-3">
        <Avatar name={article.author} size="sm" />
        <span className="text-lg text-fg-muted">{article.author}</span>
      </div>
    </div>
  );
}
