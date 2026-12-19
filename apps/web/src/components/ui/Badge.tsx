import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Small status label. `accent` for highlighted states (e.g. admin), `neutral` otherwise.
 * Padding is in `em` so it keeps its shape when the browser enlarges text.
 */
export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: 'neutral' | 'accent';
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-[0.4em] rounded-full border px-[0.75em] py-[0.2em] text-[0.8125rem] leading-normal font-semibold whitespace-nowrap',
        tone === 'accent'
          ? 'border-accent/40 bg-accent/10 text-accent'
          : 'border-line bg-surface text-fg-muted',
        className,
      )}
    >
      {children}
    </span>
  );
}
