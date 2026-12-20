import { useId } from 'react';
import { cn } from '@/lib/cn';

/** Small area chart behind a KPI (decorative; the number itself is the content). */
function Sparkline({ values, color }: { values: number[]; color: string }) {
  const id = useId();
  if (values.length < 2) return null;
  const w = 200;
  const h = 56;
  const max = Math.max(1, ...values);
  const pts = values.map(
    (v, i) => [(i / (values.length - 1)) * w, h - 4 - (v / max) * (h - 10)] as const,
  );
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="absolute inset-x-0 bottom-0 h-14 w-full"
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * Headline number with an optional change versus the previous period and a sparkline. Must be
 * a direct child of a <dl>. The trend is spelled out for screen readers, not only shown.
 */
export function KpiTile({
  label,
  value,
  hint,
  change,
  changeLabel,
  tone = 'neutral',
  spark,
  color = 'var(--color-primary)',
  size = 'md',
}: {
  label: string;
  value: string;
  hint?: string;
  /** Formatted change, e.g. "+12%". */
  change?: string | null;
  /** Full sentence for screen readers, e.g. "12% more than the previous 30 days". */
  changeLabel?: string;
  /** Colour of the change: "up" good, "down" bad. Failed logins invert this. */
  tone?: 'neutral' | 'good' | 'bad' | 'live';
  /** Daily values for the sparkline. */
  spark?: number[];
  /** CSS colour of the sparkline (a token variable). */
  color?: string;
  size?: 'md' | 'lg';
}) {
  return (
    <div
      className={cn(
        'relative flex flex-col gap-1 overflow-hidden rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-line-strong',
        spark && 'pb-16',
      )}
    >
      <dt className="flex items-center justify-between gap-2 text-[0.8125rem] text-fg-muted">
        <span className="flex items-center gap-2">
          {tone === 'live' ? (
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-success opacity-60 motion-reduce:hidden" />
              <span className="relative size-2 rounded-full bg-success" />
            </span>
          ) : null}
          {label}
        </span>
      </dt>
      <dd
        className={cn(
          'leading-tight font-semibold tracking-[-0.03em] tabular-nums',
          size === 'lg' ? 'text-[2.25rem] sm:text-[2.5rem]' : 'text-[1.625rem] sm:text-[1.75rem]',
        )}
      >
        {value}
      </dd>
      {change !== undefined || hint ? (
        <dd className="relative z-10 flex flex-wrap items-center gap-2 text-xs text-fg-subtle">
          {change ? (
            <span
              className={cn(
                'rounded-md px-1.5 py-0.5 font-mono font-semibold',
                tone === 'good' && 'bg-success-soft text-success',
                tone === 'bad' && 'bg-danger-soft text-danger',
                (tone === 'neutral' || tone === 'live') && 'bg-surface-3 text-fg-muted',
              )}
            >
              <span aria-hidden="true">{change}</span>
              {changeLabel ? <span className="sr-only">{changeLabel}</span> : null}
            </span>
          ) : null}
          {hint ? <span>{hint}</span> : null}
        </dd>
      ) : null}
      {spark ? <Sparkline values={spark} color={color} /> : null}
    </div>
  );
}
