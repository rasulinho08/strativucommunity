import { cn } from '@/lib/cn';

/** Three circles in a triangle, borrowed from the logo mark. Decorative list marker. */
export function PeopleGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 20"
      aria-hidden="true"
      focusable="false"
      className={cn('h-5 w-6 shrink-0', className)}
    >
      <defs>
        <linearGradient id="people-glyph" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--color-accent)" />
          <stop offset="1" stopColor="var(--color-primary)" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="4" r="3.25" fill="url(#people-glyph)" />
      <circle cx="4" cy="15" r="3.25" fill="url(#people-glyph)" />
      <circle cx="20" cy="15" r="3.25" fill="url(#people-glyph)" />
    </svg>
  );
}
