import { cn } from '@/lib/cn';

/** Read-only star rating; the number is in the accessible label. */
export function Stars({
  value,
  label,
  className,
}: {
  value: number;
  label: string;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label={label}
      className={cn('inline-flex items-center gap-0.5', className)}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          viewBox="0 0 20 20"
          aria-hidden="true"
          className={cn('size-4', n <= Math.round(value) ? 'text-star' : 'text-line-strong')}
        >
          <path
            fill="currentColor"
            d="M10 1.8l2.5 5.1 5.6.8-4 4 .9 5.6L10 14.6l-5 2.7.9-5.6-4-4 5.6-.8z"
          />
        </svg>
      ))}
    </span>
  );
}
