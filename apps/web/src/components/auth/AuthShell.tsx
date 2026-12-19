import type { ReactNode } from 'react';
import { Constellation } from '@/components/brand/Constellation';
import { Container } from '@/components/ui/Container';
import { cn } from '@/lib/cn';

/**
 * Two-column layout for sign-up and log-in.
 *  - lg+: brand panel on the left (intro + aside over the constellation), form on the right.
 *  - below lg: intro → form → aside, so the form is near the top on phones.
 * The brand-panel background shares grid cells with intro/aside (grid items may overlap).
 */
export function AuthShell({
  intro,
  aside,
  children,
  narrow = false,
}: {
  intro: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  /** Narrower form column (log-in). */
  narrow?: boolean;
}) {
  return (
    <Container className="py-8 md:py-12">
      <div
        className={cn(
          'grid gap-8 lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-0',
          narrow
            ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]'
            : 'lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]',
        )}
      >
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none relative hidden overflow-hidden rounded-panel border border-line lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block',
            'bg-[radial-gradient(120%_80%_at_0%_0%,color-mix(in_oklab,var(--color-primary)_30%,transparent),transparent_60%),linear-gradient(160deg,var(--color-surface),var(--color-canvas))]',
          )}
        >
          <Constellation className="absolute right-[-22%] bottom-[-18%] w-[105%] opacity-75" />
        </div>

        <div className="relative z-10 flex flex-col gap-4 lg:col-start-1 lg:row-start-1 lg:p-10 lg:pb-6">
          {intro}
        </div>

        <div className="relative z-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <div className="rounded-panel border border-line bg-surface/80 p-5 shadow-[0_30px_80px_-40px_color-mix(in_oklab,var(--color-primary)_60%,transparent)] sm:p-8 md:p-10">
            {children}
          </div>
        </div>

        {aside ? (
          <div className="relative z-10 flex flex-col gap-8 lg:col-start-1 lg:row-start-2 lg:p-10 lg:pt-4">
            {aside}
          </div>
        ) : (
          <div className="hidden min-h-48 lg:col-start-1 lg:row-start-2 lg:block" />
        )}
      </div>
    </Container>
  );
}
