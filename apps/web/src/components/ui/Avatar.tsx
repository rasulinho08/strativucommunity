import { cn } from '@/lib/cn';

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '';
  return (first + last).toLocaleUpperCase('az');
}

const SIZES = {
  sm: 'text-sm', // ≈ 36px circle
  md: 'text-base', // ≈ 40px
  lg: 'text-2xl md:text-3xl', // ≈ 84–100px
} as const;

/**
 * Initials avatar. Sized in `em` so the circle always grows with its text (browser text
 * zoom, minimum font size) instead of the letters spilling out of a fixed box.
 * Decorative: the person's name must be present as text nearby.
 */
export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-[2.6em] shrink-0 items-center justify-center rounded-full font-semibold tracking-wide',
        'bg-accent text-canvas select-none',
        size === 'lg' && 'size-[2.9em] ring-4 ring-canvas',
        SIZES[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
