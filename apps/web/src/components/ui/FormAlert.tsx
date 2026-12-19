import type { ReactNode, Ref } from 'react';
import { cn } from '@/lib/cn';

interface FormAlertProps {
  tone: 'error' | 'success';
  children: ReactNode;
  /** Pass a ref and focus it after showing, so keyboard/screen-reader users land on it. */
  ref?: Ref<HTMLDivElement>;
  className?: string;
}

/**
 * Message about a whole form submission. Errors use role="alert" (announced immediately);
 * successes use role="status" (polite). Colour is never the only signal: the text says it.
 */
export function FormAlert({ tone, children, ref, className }: FormAlertProps) {
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex flex-col gap-2 rounded-control border p-4',
        tone === 'error' ? 'border-danger/70 bg-danger/10' : 'border-success/60 bg-success/10',
        className,
      )}
    >
      {children}
    </div>
  );
}
