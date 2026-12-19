import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

/** Surface container for a self-contained block (forms, settings sections, stats). */
export function Panel({ className, ...props }: ComponentPropsWithoutRef<'section'>) {
  return (
    <section
      className={cn('rounded-panel border border-line bg-surface/70 p-5 sm:p-8', className)}
      {...props}
    />
  );
}
