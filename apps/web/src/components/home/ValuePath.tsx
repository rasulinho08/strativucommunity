import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';

const STAGES = ['knowledge', 'connection', 'trust', 'ecosystem'] as const;

/** Node diameter grows with each stage: a few people become a community. */
const NODE_SIZE = ['size-3', 'size-4', 'size-5', 'size-7'] as const;
/** Nodes appear in step with the rail (which rises from the bottom over ~1.4s). */
const NODE_DELAY = ['0.2s', '0.55s', '0.9s', '1.25s'] as const;

/**
 * Knowledge → Connection → Trust → Ecosystem, drawn as a rising path.
 * DOM order is the reading order (Knowledge first); `flex-col-reverse` stacks it bottom-up
 * so the path visibly rises towards the ecosystem.
 */
export function ValuePath({ className }: { className?: string }) {
  const t = useTranslations('home.path');

  return (
    <div className={cn('relative', className)}>
      {/* Rail: the logo gradient, rising from blue (bottom) to cyan (top). */}
      <div
        aria-hidden="true"
        className="absolute top-3 bottom-3 left-[13px] w-0.5 origin-bottom animate-rail-grow rounded-full bg-linear-to-t from-primary to-accent"
      />
      <ol aria-label={t('label')} className="relative flex flex-col-reverse gap-9">
        {STAGES.map((stage, index) => (
          <li key={stage} className="grid grid-cols-[28px_1fr] items-start gap-x-5">
            <span className="flex h-7 items-center justify-center" aria-hidden="true">
              <span
                className={cn(
                  'block animate-node-in rounded-full border-2 border-canvas',
                  NODE_SIZE[index],
                  index === STAGES.length - 1
                    ? 'bg-accent shadow-[0_0_0_6px_color-mix(in_oklab,var(--color-accent)_15%,transparent),0_0_32px_color-mix(in_oklab,var(--color-accent)_55%,transparent)]'
                    : 'bg-linear-to-br from-accent to-primary',
                )}
                style={{ animationDelay: NODE_DELAY[index] }}
              />
            </span>
            <div className="flex flex-col gap-1">
              {/* List items, not section headings: keeps the outline h1 → h2 clean. */}
              <p className="font-display text-heading">{t(`${stage}.title`)}</p>
              <p className="max-w-[38ch] text-fg-muted">{t(`${stage}.body`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
