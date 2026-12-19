import { cn } from '@/lib/cn';

/**
 * Headline number with an optional change versus the previous period. Must be a direct child
 * of a <dl>. The trend is spelled out for screen readers, not only shown as an arrow.
 */
export function KpiTile({
  label,
  value,
  hint,
  change,
  changeLabel,
  tone = 'neutral',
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
}) {
  return (
    <div className="flex flex-col gap-1 rounded-panel border border-line bg-surface p-4 shadow-1 sm:p-5">
      <dt className="flex items-center gap-2 text-sm text-fg-muted">
        {tone === 'live' ? (
          <span aria-hidden="true" className="size-2 rounded-full bg-success" />
        ) : null}
        {label}
      </dt>
      <dd className="text-[1.75rem] leading-tight font-semibold tracking-tight tabular-nums sm:text-[2rem]">
        {value}
      </dd>
      {change !== undefined || hint ? (
        <dd className="flex flex-wrap items-center gap-2 text-xs text-fg-subtle">
          {change ? (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 font-semibold',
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
    </div>
  );
}
